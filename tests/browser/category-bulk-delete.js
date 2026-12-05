/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) throw new Error("Abre una demo local nueva.");
  const api = new URL("/api/v1/", base).href;
  const categories = api + "categories";
  const endpoint = categories + "/bulk";
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const session = await page.request.get(api + "auth/me");
  assert(session.ok() && (await session.json()).isDemo, "La prueba requiere una demo local.");
  const list = async () => (await page.request.get(categories)).json();
  const row = (name) => page.getByRole("row").filter({
    has: page.getByRole("button", { name: "Acciones para " + name, exact: true }),
  });
  const checkbox = (name) => row(name).getByRole("checkbox", { name: "Seleccionar fila", exact: true });
  async function create(name, parentId) {
    const response = await page.request.post(categories, { data: { name, parentId, isActive: true } });
    assert(response.ok(), "No se creó la categoría de prueba.");
    return response.json();
  }
  const malformed = await page.request.delete(endpoint, { data: { ids: ["sin-identificador"] } });
  assert(malformed.status() === 422, "Se aceptó una selección inválida.");

  for (const width of [320, 1280]) {
    const prefix = "Baja atómica " + width;
    const parent = await create(prefix + " padre");
    const child = await create(prefix + " hija", parent.id);
    const retired = await create(prefix + " anterior");
    await page.setViewportSize({ width, height: 850 });
    const url = new URL("/dashboard/inventario/categorias", base);
    url.searchParams.set("name", prefix);
    await page.goto(url.href);
    await checkbox(parent.name).check();
    await checkbox(retired.name).check();
    const deletedElsewhere = await page.request.delete(categories + "/" + retired.id);
    assert(deletedElsewhere.status() === 204, "No se pudo preparar la selección desactualizada.");

    const role = width === 320 ? "dialog" : "alertdialog";
    await page.getByRole("button", { name: "Eliminar (2)", exact: true }).press("Enter");
    const bulk = page.getByRole(role, { name: "Eliminar categorías", exact: true });
    const impact = bulk.getByText("Los productos vinculados quedarán sin categoría.", { exact: false });
    await impact.waitFor();
    assert(await bulk.evaluate(dialog => document.getElementById(dialog.getAttribute("aria-describedby"))
      ?.textContent.includes("Los productos vinculados quedarán sin categoría.")),
    "La descripción accesible no incluye las consecuencias de la baja.");
    const rejected = page.waitForResponse(response => response.url() === endpoint && response.request().method() === "DELETE");
    await bulk.getByRole("button", { name: "Eliminar", exact: true }).press("Enter");
    const conflict = await rejected;
    const requestedIds = conflict.request().postDataJSON().ids;
    assert(conflict.status() === 409 && (await conflict.json()).code === "CATEGORY_SELECTION_CHANGED" &&
      requestedIds.length === 2 && requestedIds.includes(parent.id) && requestedIds.includes(retired.id),
      "La API no rechazó la selección completa.");
    await bulk.getByRole("alert").filter({ hasText: "ya no están disponibles" }).waitFor();
    await bulk.getByText("Tenías 2 categorías en la selección.", { exact: true }).waitFor();
    assert(await impact.count() === 0, "La revisión todavía anuncia las consecuencias de confirmar la baja.");
    await page.waitForFunction(() => document.activeElement?.textContent?.trim() === "Actualizar lista");
    assert((await list()).find(({ id }) => id === child.id)?.parentId === parent.id,
      "La baja fallida modificó la jerarquía.");
    assert(await bulk.evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth),
      "El diálogo de revisión no cabe en pantalla.");

    await bulk.getByRole("button", { name: "Actualizar lista", exact: true }).press("Enter");
    await row(retired.name).waitFor({ state: "hidden" });
    assert(await checkbox(parent.name).isChecked() && !await checkbox(child.name).isChecked(),
      "La actualización no conservó las marcas que seguían visibles.");
    await page.getByRole("button", { name: "Eliminar (1)", exact: true }).press("Enter");
    const single = page.getByRole(role, { name: "Eliminar categoría", exact: true });
    const accepted = page.waitForResponse(response => response.url() === endpoint && response.request().method() === "DELETE");
    await single.getByRole("button", { name: "Eliminar", exact: true }).press("Enter");
    const success = await accepted;
    assert(success.status() === 204 && JSON.stringify(success.request().postDataJSON().ids) === JSON.stringify([parent.id]),
      "La baja volvió a usar una selección anterior.");
    await row(parent.name).waitFor({ state: "hidden" });
    await row(child.name).waitFor();
    assert((await list()).find(({ id }) => id === child.id)?.parentId === null,
      "La subcategoría conservada no pasó al nivel raíz.");
  }
}
