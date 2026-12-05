/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) {
    throw new Error("Abre una demo local nueva de Inventra");
  }
  const assert = (condition, message) => {
    if (!condition) throw new Error(message);
  };
  const focused = locator => locator.evaluate(node => node === document.activeElement);
  const isReadRoute = url => url.pathname.startsWith("/api/v1/inventory-alerts/") && url.pathname.endsWith("/read");
  const readResponse = () => page.waitForResponse(response => isReadRoute(new URL(response.url())));
  const path = "/dashboard/configuracion/notificaciones";
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(new URL(path + "?estado=sin-leer", base).href);
  await page.getByText(/Estás en una demo temporal/).waitFor();
  const filter = page.getByRole("navigation", { name: "Filtrar notificaciones" });
  const unread = filter.getByRole("link", { name: /^Sin leer/ });
  const all = filter.getByRole("link", { name: "Todas", exact: true });
  const read = page.getByRole("button", { name: "Marcar como leída", exact: true });
  const saving = page.getByRole("button", { name: "Guardando…", exact: true });
  const activeFilter = () => page.waitForFunction(() =>
    document.activeElement?.matches('nav[aria-label="Filtrar notificaciones"] [aria-current="true"]'));
  await read.first().waitFor();
  assert(await read.count() >= 3, "La demo necesita al menos tres alertas sin leer");

  const firstContext = await read.first().getAttribute("aria-describedby");
  let releaseRead;
  const heldRead = new Promise(resolve => { releaseRead = resolve; });
  let requests = 0;
  await page.route(isReadRoute, async route => {
    requests++;
    await heldRead;
    await route.continue();
  });
  try {
    const response = readResponse();
    const confirmation = page.getByText("Alerta marcada como leída.", { exact: true });
    await read.first().press("Enter");
    await saving.waitFor();
    assert(await focused(saving) && await saving.getAttribute("aria-disabled") === "true",
      "El guardado pierde el foco o permite activar el botón");
    await page.keyboard.press("Enter");
    releaseRead();
    assert((await response).ok(), "No se guardó la lectura");
    await confirmation.waitFor();
    await page.locator('[id="' + firstContext + '"]').waitFor({ state: "detached" });
    await activeFilter();
    assert(await unread.getAttribute("aria-current") === "true" && requests === 1,
      "El foco no volvió a Sin leer o se repitió la solicitud");
  } finally {
    releaseRead();
    await page.unroute(isReadRoute);
  }
  await page.route(isReadRoute, route => route.fulfill({ status: 409 }), { times: 1 });
  await read.first().press("Enter");
  await page.getByText("La alerta cambió. Revisa las notificaciones actualizadas.", { exact: true }).waitFor();
  await activeFilter();

  let releaseConflict;
  const heldConflict = new Promise(resolve => { releaseConflict = resolve; });
  await page.route(isReadRoute, async route => {
    await heldConflict;
    await route.fulfill({ status: 409 });
  }, { times: 1 });
  const conflict = readResponse();
  await read.first().press("Enter");
  await saving.waitFor();
  await all.focus();
  releaseConflict();
  assert((await conflict).status() === 409, "No se simuló el conflicto");
  await saving.waitFor({ state: "hidden" });
  assert(await focused(all), "La actualización robó el foco que la persona ya había movido");

  await all.press("Enter");
  await page.waitForURL(url => !url.searchParams.has("estado"));
  const context = await read.first().getAttribute("aria-describedby");
  await page.route(isReadRoute, route => route.fulfill({ status: 500 }), { times: 1 });
  await read.first().press("Enter");
  await page.getByRole("alert").filter({ hasText: "No se pudo guardar la lectura." }).waitFor();
  await saving.waitFor({ state: "hidden" });
  assert(await focused(read.first()), "El error pierde el foco para reintentar");
  await read.first().press("Enter");
  await page.waitForFunction(id => document.activeElement === document.getElementById(id)?.querySelector("a"), context);

  await page.setViewportSize({ width: 1440, height: 900 });
  const readAll = page.getByRole("button", { name: "Marcar todas como leídas", exact: true });
  await readAll.press("Enter");
  await readAll.waitFor({ state: "hidden" });
  await activeFilter();
  await page.locator('a[aria-label="Notificaciones"][href="' + path + '"]').waitFor();
  assert(await focused(all) && await unread.textContent() === "Sin leer (0)",
    "La lectura colectiva pierde el foco o deja un contador desactualizado");
  return "Foco, confirmación, contador y recuperación de errores verificados con teclado";
}
