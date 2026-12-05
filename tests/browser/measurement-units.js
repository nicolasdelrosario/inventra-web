/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar las unidades de medida.");
  }
  const session = await page.request.get(origin + "/api/v1/auth/me");
  if (!session.ok() || !(await session.json()).isDemo) throw new Error("La prueba requiere una demo.");

  const units = origin + "/api/v1/units-of-measure";
  const products = origin + "/api/v1/products";
  const marker = Date.now().toString();
  const createUnit = async (name, symbol) => {
    const response = await page.request.post(units, {
      data: { name: name + " " + marker, symbol: symbol + marker, isActive: true },
    });
    if (!response.ok()) throw new Error("No se pudo preparar una unidad de prueba.");
    return response.json();
  };
  const used = await createUnit("Unidad asignada", "as");
  const spare = await createUnit("Unidad libre", "lib");
  const product = {
    name: "Con unidad " + marker, sku: "UNID-" + marker, unitOfMeasureId: used.id,
    hasVariants: false, hasLots: false, minStock: 0, maxStock: 0,
    costPriceCents: 100, salePriceCents: 200, isActive: true,
  };
  const assigned = await page.request.post(products, { data: product });
  if (!assigned.ok()) throw new Error("No se pudo preparar un producto con unidad.");
  const { id: productId } = await assigned.json();
  const deactivated = await page.request.patch(units + "/" + used.id, {
    data: { name: used.name, symbol: used.symbol, isActive: false },
  });
  if (!deactivated.ok()) throw new Error("No se pudo desactivar la unidad de prueba.");
  const invalid = await page.request.post(products, { data: { ...product, sku: product.sku + "-INACTIVA" } });
  if (invalid.status() !== 400) throw new Error("El servidor aceptó una asignación nueva a una unidad inactiva.");

  await page.setViewportSize({ width: 320, height: 620 });
  await page.goto(origin + "/dashboard/inventario/unidades?perPage=100");
  const dialog = page.getByRole("dialog");
  const name = dialog.getByRole("textbox", { name: "Nombre", exact: true });
  const symbol = dialog.getByRole("textbox", { name: "Abreviación", exact: true });
  const openEdit = async (unit) => {
    await page.getByRole("button", { name: "Acciones para " + unit.name, exact: true }).press("Enter");
    await page.locator('[role="menu"][data-state="open"]')
      .getByRole("menuitem", { name: "Editar", exact: true }).press("Enter");
    await dialog.getByRole("heading", { name: "Editar unidad de medida", exact: true }).waitFor();
  };
  await openEdit(used);
  await symbol.fill("   ");
  await dialog.getByRole("button", { name: "Guardar", exact: true }).press("Enter");
  await dialog.getByText("Ingresa la abreviación de la unidad de medida.", { exact: true }).waitFor();
  await page.waitForFunction(() => document.activeElement?.getAttribute("aria-invalid") === "true");
  await name.fill("Nombre descartado");
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).press("Enter");
  await page.waitForFunction((unit) =>
    document.activeElement?.getAttribute("aria-label") === "Acciones para " + unit, used.name);
  await openEdit(spare);
  if (await name.inputValue() !== spare.name) throw new Error("La edición heredó el borrador descartado.");
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).press("Enter");
  await page.waitForFunction(() => document.body.style.pointerEvents !== "none");

  const checkbox = (unit) => page.getByRole("row")
    .filter({ has: page.getByRole("cell", { name: unit.name, exact: true }) })
    .getByRole("checkbox", { name: "Seleccionar fila" });
  const confirm = dialog.getByRole("button", { name: "Eliminar", exact: true });
  await checkbox(used).check();
  await checkbox(spare).check();
  await page.getByRole("button", { name: "Eliminar (2)", exact: true }).press("Enter");
  await confirm.press("Enter");
  await dialog.getByRole("alert").filter({ hasText: /unidad asignada a productos/ }).waitFor();
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).press("Enter");
  if (!await checkbox(used).isChecked() || !await checkbox(spare).isChecked()) {
    throw new Error("El conflicto descartó las filas seleccionadas.");
  }
  await checkbox(used).uncheck();
  await page.getByRole("button", { name: "Eliminar (1)", exact: true }).press("Enter");
  await confirm.press("Enter");
  await page.getByText("Unidad de medida eliminada", { exact: true }).waitFor();
  await page.getByRole("cell", { name: spare.name, exact: true }).waitFor({ state: "detached" });

  await page.goto(origin + "/dashboard/inventario/productos?" + new URLSearchParams({ name: product.name }));
  await page.getByRole("button", { name: "Acciones para " + product.name + ", " + product.sku, exact: true }).press("Enter");
  await page.getByRole("menuitem", { name: "Editar", exact: true }).press("Enter");
  await dialog.getByRole("combobox", { name: "Unidad de medida", exact: true })
    .getByText(used.name + " (no disponible)", { exact: true }).waitFor();
  const saved = page.waitForResponse(response =>
    response.request().method() === "PATCH" && response.url() === products + "/" + productId);
  await dialog.getByRole("button", { name: "Guardar", exact: true }).press("Enter");
  const response = await saved;
  if (!response.ok() || (await response.json()).unitOfMeasureId !== used.id) {
    throw new Error("La edición del producto perdió su unidad anterior.");
  }
  return "Baja atómica, selección, foco y unidad histórica comprobados.";
}
