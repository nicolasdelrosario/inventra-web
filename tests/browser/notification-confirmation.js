/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local nueva para verificar Notificaciones.");
  }
  const api = origin + "/api/v1/";
  const session = await (await page.request.get(api + "auth/me")).json();
  if (!session.isDemo) throw new Error("La prueba requiere una demo local.");
  const countUrl = api + "inventory-alerts/unread-count";
  const alertsUrl = api + "inventory-alerts/";
  const { count } = await (await page.request.get(countUrl)).json();
  if (count < 2) throw new Error("La demo requiere al menos dos alertas sin leer.");
  const bell = (unread) => page.getByRole("link", {
    name: unread ? `Notificaciones, ${unread} ${unread === 1 ? "alerta" : "alertas"} sin leer` : "Notificaciones",
    exact: true,
  }).and(page.locator("a[aria-label]"));
  const invalidCount = (route) => route.fulfill({ json: { count: "actualizando" } });
  const fakeConfirmation = (route) => route.fulfill({ body: "Respuesta sin confirmación" });

  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto(origin + "/dashboard", { waitUntil: "networkidle" });
  await bell(count).waitFor();
  await page.route(countUrl, invalidCount);
  try {
    await bell(count).click();
    const unavailable = page.getByRole("link", { name: "Notificaciones, contador no disponible", exact: true });
    await unavailable.waitFor({ timeout: 15000 });
    if (await bell(count).count() || !(await unavailable.getAttribute("href")).endsWith("notificaciones")) {
      throw new Error("La campana presenta un conteo inválido o pierde el enlace.");
    }
  } finally {
    await page.unroute(countUrl, invalidCount);
  }
  await page.reload({ waitUntil: "networkidle" });
  await bell(count).waitFor();

  const error = page.getByRole("alert").filter({ hasText: "No se pudo guardar la lectura." });
  const cases = [
    { button: page.getByRole("button", { name: "Marcar como leída", exact: true }).first(), endpoint: alertsUrl + "*/read", remaining: count - 1 },
    { button: page.getByRole("button", { name: "Marcar todas como leídas", exact: true }), endpoint: alertsUrl + "read-all", remaining: 0 },
  ];
  for (const { button, endpoint, remaining } of cases) {
    await page.route(endpoint, fakeConfirmation, { times: 1 });
    await button.press("Enter");
    await error.waitFor({ timeout: 8000 });
    const id = await error.getAttribute("id");
    if (!id || !(await button.getAttribute("aria-describedby"))?.split(" ").includes(id) ||
      !await button.evaluate((element) => document.activeElement === element)) {
      throw new Error("El control perdió el foco o la descripción del error.");
    }
    const current = await (await page.request.get(countUrl)).json();
    if (current.count <= remaining) throw new Error("La respuesta de prueba cambió las lecturas.");
    await button.press("Enter");
    await error.waitFor({ state: "hidden" });
    await bell(remaining).waitFor();
  }
  return "Conteo inválido recuperable y confirmaciones individuales y colectivas verificadas.";
}
