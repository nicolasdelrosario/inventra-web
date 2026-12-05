/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) throw new Error("Abre una demo local de Inventra.");
  const api = new URL("/api/v1/", base).href;
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const session = await page.request.get(api + "auth/me");
  assert(session.ok() && (await session.json()).isDemo, "La prueba requiere una demo local nueva.");
  const payload = (name, sku) => ({
    name, sku, hasLots: false, hasVariants: false, isActive: true, minStock: 5,
    maxStock: 100, costPriceCents: 100, salePriceCents: 200,
  });
  const add = async data => {
    const response = await page.request.post(api + "products", { data });
    assert(response.ok(), "No se pudo crear el producto de prueba.");
    return response.json();
  };
  const path = "/dashboard/configuracion/notificaciones";
  const data = payload("Aviso local a resolver", "AVISO-PARA-RESOLVER");
  const outdated = await add(data);
  const removedData = payload("Aviso retirado del catálogo", "AVISO-RETIRADO");
  const removed = await add(removedData);
  await page.setViewportSize({ width: 320, height: 830 });
  await page.goto(new URL(path + "?estado=sin-leer", base).href);
  const filters = page.getByRole("navigation", { name: "Filtrar notificaciones" });
  const focusOnUnread = () => page.waitForFunction(() =>
    document.activeElement?.matches('nav[aria-label="Filtrar notificaciones"] a[aria-current="true"]'));
  const list = page.getByRole("list", { name: "Alertas activas", exact: true });
  const readResponse = () => page.waitForResponse(response => response.request().method() === "POST" &&
    /\/inventory-alerts\/[^/]+\/read$/.test(new URL(response.url()).pathname));
  const outdatedRow = list.getByRole("listitem").filter({ hasText: data.name });
  await outdatedRow.waitFor();
  const resolved = await page.request.patch(api + "products/" + outdated.id, { data: { ...data, minStock: 0 } });
  assert(resolved.ok(), "No se resolvió el aviso desde el inventario.");
  const individual = readResponse();
  await outdatedRow.getByRole("button", { name: "Marcar como leída", exact: true }).press("Enter");
  assert((await individual).status() === 409, "Se aceptó la lectura de un aviso resuelto.");
  await page.getByText("La alerta cambió. Revisa las notificaciones actualizadas.", { exact: true }).waitFor();
  await outdatedRow.waitFor({ state: "detached" });
  await focusOnUnread();

  const removedRow = list.getByRole("listitem").filter({ hasText: removedData.name });
  await removedRow.waitFor();
  const beforeRemoval = await page.request.get(api + "inventory-alerts/unread-count");
  assert(beforeRemoval.ok(), "No se pudo verificar el contador previo a la baja.");
  const unreadAfterRemoval = (await beforeRemoval.json()).count - 1;
  assert((await page.request.delete(api + "products/" + removed.id)).ok(), "No se pudo retirar el producto de demo.");
  const staleRead = readResponse();
  await removedRow.getByRole("button", { name: "Marcar como leída", exact: true }).press("Enter");
  const staleStatus = (await staleRead).status();
  assert(staleStatus === 409, `La lectura de un aviso eliminado devolvió ${staleStatus} en vez de 409.`);
  await removedRow.waitFor({ state: "detached" });
  await focusOnUnread();
  await filters.getByRole("link", { name: `Sin leer (${unreadAfterRemoval})`, exact: true }).waitFor();
  const bellLabel = `Notificaciones, ${unreadAfterRemoval} ${unreadAfterRemoval === 1 ? "alerta" : "alertas"} sin leer`;
  await page.getByRole("link", { name: bellLabel, exact: true }).waitFor();

  const incoming = payload("Aviso local recién generado", "AVISO-RECIEN-GENERADO");
  await add(incoming);
  const collective = page.waitForResponse(response => response.url() === api + "inventory-alerts/read-all");
  await page.getByRole("button", { name: "Marcar todas como leídas", exact: true }).press("Enter");
  assert((await collective).status() === 204, "Falló la lectura colectiva.");
  await filters.getByRole("link", { name: "Sin leer (0)", exact: true }).waitFor();
  await page.getByText("No tienes alertas sin leer.", { exact: true }).waitFor();
  await page.locator('a[aria-label="Notificaciones"][href="' + path + '"]').waitFor();
  await focusOnUnread();
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "La actualización desborda a 320 px.");
  await filters.getByRole("link", { name: "Todas", exact: true }).press("Enter");
  const incomingRow = list.getByRole("listitem").filter({ hasText: incoming.name });
  await incomingRow.getByText("Leída", { exact: true }).waitFor();
  assert(await outdatedRow.count() === 0, "El aviso resuelto regresó al listado.");
  return "Lectura ante resolución o baja, contador y foco móvil verificados";
}
