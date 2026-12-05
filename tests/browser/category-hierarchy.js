/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar la jerarquía de categorías.");
  }
  const session = await page.request.get(origin + "/api/v1/auth/me");
  if (!session.ok() || !(await session.json()).isDemo) throw new Error("La prueba requiere una demo.");
  const api = origin + "/api/v1/categories";
  const [{id: tagId, name: tagName}] = await (await page.request.get(origin + "/api/v1/tags")).json();
  const marker = Date.now().toString();
  const create = async (name, parentId, tagIds) => {
    const response = await page.request.post(api, {
      data: { name: name + " " + marker, parentId, tagIds, isActive: true },
    });
    if (!response.ok()) throw new Error("No se pudo crear la categoría de prueba.");
    return response.json();
  };
  const parent = await create("Familia", null, [tagId]);
  const child = await create("Subfamilia", parent.id);
  const leaf = await create("Rama", child.id);
  const inactive = await page.request.patch(api + "/" + child.id, {
    data: { name: child.name, isActive: false },
  });
  if (!inactive.ok()) throw new Error("No se pudo desactivar la categoría de prueba.");
  const invalid = await page.request.patch(api + "/" + parent.id, {
    data: { name: parent.name, parentId: leaf.id, isActive: true },
  });
  if (invalid.status() !== 400) throw new Error("El servidor aceptó un ciclo de categorías.");

  await page.setViewportSize({ width: 320, height: 620 });
  await page.goto(origin + "/dashboard/inventario/categorias");
  const dialog = page.getByRole("dialog", { name: "Editar categoría", exact: true });
  const name = dialog.getByRole("textbox", { name: "Nombre", exact: true });
  const parentField = dialog.getByRole("combobox", { name: "Categoría padre", exact: true });
  const save = dialog.getByRole("button", { name: "Guardar", exact: true });
  const open = async (category) => {
    await page.getByRole("button", { name: "Acciones para " + category.name, exact: true }).press("Enter");
    await page.getByRole("menuitem", { name: "Editar", exact: true }).press("Enter");
    await dialog.waitFor();
  };

  await open(parent);
  await name.fill("   ");
  await save.press("Enter");
  await dialog.getByText("Ingresa el nombre de la categoría.", { exact: true }).waitFor();
  await page.waitForFunction(() => document.activeElement?.getAttribute("aria-invalid") === "true");
  await parentField.press("Enter");
  await page.getByRole("option", { name: "Bebidas", exact: true }).waitFor();
  if (await page.getByRole("option", { name: parent.name, exact: true }).count() ||
      await page.getByRole("option", { name: leaf.name, exact: true }).count()) {
    throw new Error("El selector ofrece la categoría editada o una subcategoría.");
  }
  await page.keyboard.press("Escape");
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).press("Enter");
  await page.waitForFunction((category) =>
    document.activeElement?.getAttribute("aria-label") === "Acciones para " + category, parent.name);

  await open(leaf);
  if (await name.inputValue() !== leaf.name) throw new Error("La hoja heredó el borrador descartado.");
  await parentField.getByText(child.name + " (no disponible)", { exact: true }).waitFor();
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).press("Enter");

  await open(parent);
  await parentField.press("Enter");
  await page.getByRole("option", { name: "Bebidas", exact: true }).press("Enter");
  await save.press("Enter");
  await page.getByText("Categoría actualizada", { exact: true }).waitFor();
  const row = page.getByRole("row").filter({ has: page.getByRole("cell", { name: parent.name, exact: true }) });
  await row.getByText("Bebidas", { exact: true }).waitFor();
  await row.getByText(tagName, { exact: true }).waitFor();
  return "Jerarquía, edición móvil, foco y conservación de etiquetas comprobados.";
}
