/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const { hostname, origin } = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(hostname)) throw new Error("Abre una demo local de Inventra");
  const alertsPath = "/dashboard/alertas";
  const notificationsPath = "/dashboard/configuracion/notificaciones";
  const upcomingType = "lot_expiring";
  const api = `${origin}/api/v1/inventory-alerts`;
  const response = await page.request.get(api);
  const alerts = response.ok() ? await response.json() : [];
  const unread = alerts.filter(alert => !alert.isRead);
  const upcoming = alerts.filter(alert => alert.type === upcomingType);
  const upcomingUnread = upcoming.filter(alert => !alert.isRead).length;
  if (!upcomingUnread || !unread.some(alert => alert.type === "stock_low") ||
      alerts.some(alert => alert.type === "lot_expired")) {
    throw new Error("La demo necesita stock bajo y próximos vencimientos sin leer, sin lotes vencidos");
  }

  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(origin + alertsPath + "?tipo=lot_expired&page=99");
  await page.getByText("No hay alertas activas de este tipo.", { exact: true }).waitFor();
  const selector = page.getByRole("combobox", { name: "Tipo de alerta", exact: true });
  const filter = page.getByRole("button", { name: "Filtrar", exact: true });
  const list = page.getByRole("list", { name: "Alertas activas", exact: true });
  async function selectType(type, keepUnread) {
    await selector.selectOption(type);
    await filter.press("Enter");
    await page.waitForURL(url => (
      (url.searchParams.get("tipo") ?? "") === type &&
      (url.searchParams.get("estado") === "sin-leer") === keepUnread &&
      !url.searchParams.has("page")
    ));
  }

  await selectType(upcomingType, false);
  await list.waitFor();
  if (await list.getByRole("listitem").count() !== upcoming.length ||
      await list.getByText(/^Stock bajo/).count() !== 0) {
    throw new Error("Alertas mezcló condiciones de otro tipo");
  }

  await page.goto(origin + notificationsPath + "?tipo=" + upcomingType);
  const bell = page.getByRole("link", { name: `Notificaciones, ${unread.length} alertas sin leer`, exact: true });
  await bell.waitFor();
  await page.getByRole("link", { name: `Sin leer (${upcomingUnread})`, exact: true }).press("Enter");
  await page.waitForURL(url => url.searchParams.get("estado") === "sin-leer" && url.searchParams.get("tipo") === upcomingType);
  await list.waitFor();
  if (await list.getByRole("listitem").count() !== upcomingUnread) {
    throw new Error("El filtro de lectura dejó filas de otro tipo o ya leídas");
  }

  await selectType("", true);
  await page.getByRole("link", { name: `Sin leer (${unread.length})`, exact: true }).waitFor();
  await list.getByText(/^Stock bajo/).first().waitFor();
  await selectType(upcomingType, true);
  if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) {
    throw new Error("El filtro por tipo desborda en móvil");
  }

  await page.getByRole("button", { name: "Marcar todos los tipos como leídos", exact: true }).press("Enter");
  await page.getByText("No tienes alertas sin leer de este tipo.", { exact: true }).waitFor();
  await page.locator("header a").and(page.getByRole("link", { name: "Notificaciones", exact: true })).waitFor();
  const countResponse = await page.request.get(`${api}/unread-count`);
  if (!countResponse.ok() || (await countResponse.json()).count !== 0) {
    throw new Error("La lectura colectiva dejó alertas pendientes de otro tipo");
  }
  return "Filtro, conteo personal, lectura colectiva y navegación por teclado verificados a 320 px";
}
