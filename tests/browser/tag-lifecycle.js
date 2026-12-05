/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar las etiquetas.");
  }
  const api = origin + "/api/v1";
  async function request(method, path, data) {
    const response = await page.request.fetch(api + path, { method, data });
    if (!response.ok()) throw new Error(`${method} ${path}: ${response.status()} ${await response.text()}`);
    return response.json();
  }
  if (!(await request("GET", "/auth/me")).isDemo) throw new Error("La prueba requiere una demo.");

  const marker = Date.now().toString();
  const [used, free, active] = await Promise.all(["Asignada", "Libre", "Seleccionable"].map((label) =>
    request("POST", "/tags", { name: label + " " + marker, color: "blue", isActive: true })));
  const productData = {
    name: "Producto etiquetado " + marker, sku: "TAG-" + marker, hasVariants: false, hasLots: false,
    minStock: 0, maxStock: 0, costPriceCents: 100, salePriceCents: 200, isActive: true,
  };
  const product = await request("POST", "/products", { ...productData, tagIds: [used.id] });
  const category = await request("POST", "/categories", { name: "Categoría etiquetada " + marker, isActive: true, tagIds: [used.id] });
  const productPage = origin + "/dashboard/inventario/productos/" + product.id;
  await request("PATCH", "/products/" + product.id, { ...productData, description: "Cambio sin etiquetas." });
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(productPage);
  await page.getByRole("main").getByText(used.name, { exact: true }).waitFor();

  await page.goto(origin + "/dashboard/configuracion/etiquetas?perPage=100");
  await page.getByRole("button", { name: "Nueva etiqueta", exact: true }).press("Enter");
  const create = page.getByRole("dialog", { name: "Crear etiqueta", exact: true });
  const name = create.getByRole("textbox", { name: "Nombre", exact: true });
  await name.fill("   ");
  await create.getByRole("button", { name: "Crear", exact: true }).press("Enter");
  await create.getByRole("alert").filter({ hasText: "Ingresa el nombre de la etiqueta." }).waitFor();
  await page.waitForFunction(id => document.activeElement?.id === id, await name.getAttribute("id"));
  await create.getByRole("button", { name: "Cancelar", exact: true }).press("Enter");

  const edit = page.getByRole("dialog", { name: "Editar etiqueta", exact: true });
  const action = (tag) => page.getByRole("button", { name: "Acciones para " + tag.name, exact: true });
  const menuEdit = () => page.locator('[role="menu"][data-state="open"]').getByRole("menuitem", { name: "Editar", exact: true });
  await action(free).press("Enter");
  await menuEdit().press("Enter");
  await edit.getByRole("textbox", { name: "Nombre", exact: true }).fill("Borrador descartado");
  await edit.getByRole("button", { name: "Cancelar", exact: true }).press("Enter");
  await page.waitForFunction(label => document.activeElement?.getAttribute("aria-label") === label, "Acciones para " + free.name);
  await action(used).click();
  await menuEdit().click();
  if (await edit.getByRole("textbox", { name: "Nombre", exact: true }).inputValue() !== used.name) {
    throw new Error("La hoja cargó el borrador de otra etiqueta.");
  }
  await edit.getByRole("switch", { name: "Etiqueta activa", exact: true }).click();
  await edit.getByRole("button", { name: "Guardar", exact: true }).press("Enter");
  const row = (tag) => page.getByRole("row").filter({ has: page.getByRole("cell", { name: tag.name, exact: true }) });
  await row(used).getByText("Inactivo", { exact: true }).waitFor();
  await edit.waitFor({ state: "hidden" });
  const checkbox = (tag) => row(tag).getByRole("checkbox", { name: "Seleccionar fila", exact: true });
  await checkbox(used).check();
  await checkbox(free).check();
  await page.getByRole("button", { name: "Eliminar (2)", exact: true }).press("Enter");
  const deletion = page.getByRole("dialog", { name: "Eliminar etiquetas", exact: true });
  await deletion.getByRole("button", { name: "Eliminar", exact: true }).press("Enter");
  await deletion.getByRole("alert").filter({ hasText: "La selección incluye una etiqueta asignada" }).waitFor();
  await deletion.getByRole("button", { name: "Cancelar", exact: true }).press("Enter");
  if (!await checkbox(used).isChecked() || !await checkbox(free).isChecked()) {
    throw new Error("El conflicto perdió la selección de etiquetas.");
  }
  await checkbox(used).uncheck();
  await page.getByRole("button", { name: "Eliminar (1)", exact: true }).press("Enter");
  await page.getByRole("dialog", { name: "Eliminar etiqueta", exact: true }).getByRole("button", {
    name: "Eliminar", exact: true,
  }).press("Enter");
  await row(free).waitFor({ state: "detached" });

  await page.goto(productPage);
  await page.getByRole("button", { name: "Editar", exact: true }).press("Enter");
  const productEdit = page.getByRole("dialog", { name: "Editar producto", exact: true });
  await productEdit.getByText("· Inactiva", { exact: true }).waitFor();
  const remove = productEdit.getByRole("button", { name: "Quitar etiqueta " + used.name, exact: true });
  await remove.waitFor();
  await productEdit.getByRole("button", { name: "Agregar etiquetas", exact: true }).click();
  const search = page.getByRole("combobox", { name: "Buscar etiqueta", exact: true });
  await search.fill(used.name);
  await page.getByText("No hay coincidencias.", { exact: true }).waitFor();
  await search.fill(active.name);
  await page.getByRole("option", { name: active.name, exact: true }).waitFor();
  await search.press("Enter");
  await page.keyboard.press("Escape");
  await remove.click();
  const patched = page.waitForResponse(res => res.request().method() === "PATCH" && res.url() === api + "/products/" + product.id);
  await productEdit.getByRole("button", { name: "Guardar", exact: true }).press("Enter");
  const updated = await patched;
  if (!updated.ok() || JSON.stringify(updated.request().postDataJSON().tagIds) !== JSON.stringify([active.id])) {
    throw new Error("La edición no guardó únicamente la etiqueta elegida.");
  }
  await productEdit.waitFor({ state: "hidden" });
  await page.goto(productPage);
  await page.getByRole("main").getByText(active.name, { exact: true }).waitFor();
  await page.goto(origin + "/dashboard/inventario/categorias?name=" + encodeURIComponent(category.name));
  await page.getByRole("button", { name: "Acciones para " + category.name, exact: true }).press("Enter");
  await menuEdit().press("Enter");
  await page.getByRole("dialog", { name: "Editar categoría", exact: true }).getByText("· Inactiva", { exact: true }).waitFor();
  return "Asignaciones, edición móvil, búsqueda y baja atómica verificadas.";
}
