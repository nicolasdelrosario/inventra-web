/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar los controles de proveedor y producto");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin + "/dashboard/proveedores");
  await page.getByText(/Estás en una demo temporal/).waitFor();
  await page.getByRole("navigation", { name: "Ruta de navegación", exact: true }).waitFor();
  const newSupplier = page.getByRole("button", { name: "Nuevo proveedor" });
  await newSupplier.press("Enter");
  const sheet = page.getByRole("dialog", { name: "Crear proveedor" });
  await sheet.getByRole("button", { name: "Cerrar", exact: true }).press("Enter");
  await sheet.waitFor({ state: "hidden" });

  const suppliers = page.getByRole("table", { name: "Proveedores", exact: true });
  const rowSelect = suppliers.getByRole("checkbox", { name: "Seleccionar fila", exact: true }).first();
  await rowSelect.press("Space");
  const actions = page.getByRole("toolbar", { name: "Acciones de selección", exact: true });
  await actions.getByRole("button", { name: "Limpiar selección", exact: true }).press("Enter");
  await actions.waitFor({ state: "hidden" });
  if (await rowSelect.getAttribute("aria-checked") !== "false") {
    throw new Error("El control no limpió la selección visible");
  }

  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto(origin + "/dashboard/inventario/productos");
  await page.getByRole("button", { name: "Acciones para Botella reutilizable, DEMO-BOT-750", exact: true }).press("Enter");
  await page.getByRole("menuitem", { name: "Ver detalles", exact: true }).press("Enter");
  await page.getByRole("button", { name: "Generar variantes", exact: true }).press("Enter");
  const dialog = page.getByRole("dialog", { name: "Generar variantes", exact: true });
  await dialog.getByRole("button", { name: "Cerrar", exact: true }).press("Enter");
  await dialog.waitFor({ state: "hidden" });
  return "Nombres accesibles de navegación, cierre y selección verificados";
}
