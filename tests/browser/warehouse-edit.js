/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para probar el formulario de almacenes.");
  }
  const session = await page.request.get(origin + "/api/v1/auth/me");
  if (!session.ok() || !(await session.json()).isDemo) {
    throw new Error("La prueba requiere una sesión de demo.");
  }

  await page.setViewportSize({ width: 320, height: 620 });
  await page.goto(origin + "/dashboard/almacenes/mis-almacenes");
  await page.getByRole("button", { name: "Nuevo almacén", exact: true }).press("Enter");
  const dialog = page.getByRole("dialog");
  const name = dialog.getByRole("textbox", { name: "Nombre", exact: true });
  const address = dialog.getByRole("textbox", { name: "Dirección", exact: true });
  await name.fill("    ");
  await dialog.getByRole("button", { name: "Crear", exact: true }).press("Enter");
  await dialog.getByText("Ingresa el nombre del almacén.", { exact: true }).waitFor();
  await page.waitForFunction(() => document.activeElement?.getAttribute("aria-invalid") === "true");
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).press("Enter");

  const openWarehouse = async (warehouse) => {
    await page.getByRole("button", { name: "Acciones para " + warehouse, exact: true }).press("Enter");
    await page.getByRole("menuitem", { name: "Editar", exact: true }).press("Enter");
    await dialog.getByRole("heading", { name: "Editar almacén", exact: true }).waitFor();
  };
  await openWarehouse("Almacén Central");
  await name.fill("Nombre que no se guarda");
  await address.fill("Dirección que no se guarda");
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).press("Enter");
  await page.waitForFunction(() =>
    document.activeElement?.getAttribute("aria-label") === "Acciones para Almacén Central");

  await openWarehouse("Tienda Miraflores");
  if (await name.inputValue() !== "Tienda Miraflores" || await address.inputValue() === "Dirección que no se guarda") {
    throw new Error("La edición conservó los datos descartados de otra fila.");
  }
  const errors = [];
  const recordError = (error) => errors.push(error.message);
  page.on("pageerror", recordError);
  await page.route(origin + "/api/v1/warehouses/*", (route) =>
    route.fulfill({ status: 400, json: { message: "El responsable no está disponible en esta empresa." } }),
  { times: 1 });
  try {
    await address.fill("Dirección para reintentar");
    await dialog.getByRole("button", { name: "Guardar", exact: true }).press("Enter");
    await page.getByText("El responsable no está disponible en esta empresa.", { exact: true }).waitFor();
    if (await address.inputValue() !== "Dirección para reintentar" || errors.length > 0) {
      throw new Error("El rechazo de la asignación interrumpió o descartó la edición.");
    }
  } finally {
    page.off("pageerror", recordError);
  }
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).press("Enter");
  return "Validación, foco de teclado, errores de guardado y borradores por almacén comprobados.";
}
