/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) throw new Error("Abre una demo local preparada.");
  const api = new URL("/api/v1/", base).href;
  const members = api + "memberships";
  const endpoint = members + "/bulk";
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  async function read(url) {
    const response = await page.request.get(url);
    assert(response.ok(), "No se pudo consultar la demo.");
    return response.json();
  }
  const me = await read(api + "auth/me");
  assert(me.isDemo, "La prueba requiere una demo local.");
  const initial = await read(members);
  const first = initial.find(({ name }) => name === "Miembro lote A");
  const second = initial.find(({ name }) => name === "Miembro lote B");
  assert(first && second, "Prepara una demo con los miembros de prueba Miembro lote A y Miembro lote B.");
  const url = new URL("/dashboard/configuracion/usuarios", base).href;
  const bar = page.getByRole("toolbar", { name: "Acciones de selección" });
  const rowMenu = (email) => page.getByRole("button", { name: "Acciones para " + email, exact: true });
  const row = (email) => page.getByRole("row").filter({ has: rowMenu(email) });
  const checkbox = (email) => row(email).getByRole("checkbox", { name: "Seleccionar fila", exact: true });
  const bulkResponse = () => page.waitForResponse(response => response.url() === endpoint && response.request().method() === "DELETE");

  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto(url);
  await checkbox(me.email).check();
  await checkbox(first.email).check();
  await bar.getByRole("button", { name: "Eliminar (2)", exact: true }).press("Enter");
  const mobile = page.getByRole("dialog", { name: "Eliminar membresías", exact: true });
  await mobile.getByText(/Se conservarán su cuenta y sus demás membresías/).waitFor();
  const protectsAdministrator = bulkResponse();
  await mobile.getByRole("button", { name: "Eliminar", exact: true }).press("Enter");
  assert((await protectsAdministrator).status() === 400, "Se aceptó la baja del último administrador.");
  await mobile.getByRole("alert").filter({ hasText: "La empresa debe conservar un administrador activo" }).waitFor();
  await mobile.getByText("Tenías 2 membresías en la selección.", { exact: true }).waitFor();
  const preserved = await read(members);
  assert(preserved.some(({ id }) => id === me.userId) && preserved.some(({ id }) => id === first.id),
    "El rechazo quitó a un miembro de la selección.");
  assert(await mobile.evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth), "El diálogo desborda en móvil.");
  await mobile.getByRole("button", { name: "Cancelar", exact: true }).press("Enter");
  await mobile.waitFor({ state: "hidden" });
  assert(await checkbox(me.email).isChecked() && await checkbox(first.email).isChecked(),
    "El rechazo descartó la selección.");
  await bar.getByRole("button", { name: "Limpiar selección", exact: true }).press("Enter");

  await page.setViewportSize({ width: 1280, height: 850 });
  await rowMenu(first.email).press("Enter");
  await page.getByRole("menuitem", { name: "Quitar de la empresa", exact: true }).press("Enter");
  const singular = page.getByRole("alertdialog", { name: "Eliminar membresía", exact: true });
  await singular.getByRole("button", { name: "Cancelar", exact: true }).press("Enter");
  await singular.waitFor({ state: "hidden" });
  await checkbox(first.email).check();
  await checkbox(second.email).check();
  const removedElsewhere = await page.request.delete(members + "/" + second.id);
  assert(removedElsewhere.status() === 200, "La ruta individual no confirmó la baja.");
  await bar.getByRole("button", { name: "Eliminar (2)", exact: true }).press("Enter");
  const desktop = page.getByRole("alertdialog", { name: "Eliminar membresías", exact: true });
  const stale = bulkResponse();
  await desktop.getByRole("button", { name: "Eliminar", exact: true }).press("Enter");
  const conflict = await stale;
  assert(conflict.status() === 409 && (await conflict.json()).code === "MEMBERSHIP_SELECTION_CHANGED",
    "La API no rechazó la selección desactualizada.");
  await desktop.getByRole("alert").filter({ hasText: "ya no están disponibles" }).waitFor();
  await page.waitForFunction(() => document.activeElement?.textContent?.trim() === "Actualizar lista");
  assert((await read(members)).some(({ id }) => id === first.id), "La selección desactualizada se aplicó parcialmente.");
  await desktop.getByRole("button", { name: "Actualizar lista", exact: true }).press("Enter");
  await row(second.email).waitFor({ state: "hidden" });
  assert(await checkbox(first.email).isChecked(), "La actualización perdió las marcas visibles.");
  await bar.getByRole("button", { name: "Eliminar (1)", exact: true }).press("Enter");
  const completed = bulkResponse();
  await singular.getByRole("button", { name: "Eliminar", exact: true }).press("Enter");
  const success = await completed;
  assert(success.status() === 204 && JSON.stringify(success.request().postDataJSON().ids) === JSON.stringify([first.id]),
    "La baja volvió a usar la selección anterior.");
  await row(first.email).waitFor({ state: "hidden" });
  await row(me.email).waitFor();
}
