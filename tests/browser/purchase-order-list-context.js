/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) {
    throw new Error("Abre una demo local con al menos 21 órdenes recibidas, con entregas en la más antigua");
  }
  const assert = (condition, message) => {
    if (!condition) throw new Error(message);
  };
  const path = "/dashboard/operaciones/ordenes";
  const keepsContext = url => url.searchParams.get("q") === "PO" &&
    url.searchParams.get("status") === "received" && url.searchParams.get("page") === "2";
  const matchesList = url => url.pathname === path && keepsContext(url) &&
    url.hash === "#ordenes" && !url.searchParams.has("recepciones");

  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto(new URL(path + "?q=PO&status=received", base).href);
  await page.getByText(/Estás en una demo temporal/).waitFor();
  await page.getByRole("navigation", { name: "Paginación de órdenes" }).getByRole("link", { name: "Siguiente" }).click();
  await page.waitForURL(matchesList);
  const listUrl = new URL(page.url());
  const order = page.getByRole("list", { name: "Órdenes encontradas" }).getByRole("link").first();
  await order.press("Enter");
  await page.waitForURL(url => url.pathname.startsWith(path + "/") && keepsContext(url));
  const detailUrl = new URL(page.url());
  await page.getByRole("heading", { name: /^PO-/ }).waitFor();
  const detailHeader = page.locator("header").filter({ has: page.getByRole("heading", { level: 1 }) });
  const listLink = detailHeader.getByRole("link", { name: "Órdenes de compra", exact: true });
  assert(matchesList(new URL(await listLink.getAttribute("href"), base)), "El detalle pierde la página del listado");
  assert(!(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)), "El detalle ensancha la vista móvil");

  const oldReceipts = new URL(detailUrl);
  oldReceipts.searchParams.set("recepciones", "2");
  await page.goto(oldReceipts.href);
  await page.getByRole("link", { name: "Volver al inicio del historial", exact: true }).click();
  await page.waitForURL(url => url.pathname === detailUrl.pathname && keepsContext(url) &&
    !url.searchParams.has("recepciones") && url.hash === "#recepciones");
  await listLink.press("Enter");
  await page.waitForURL(matchesList);
  await page.getByText("Página 2", { exact: true }).waitFor();

  await page.goto(new URL(detailUrl.pathname, base).href);
  assert(await listLink.getAttribute("href") === path, "Un enlace directo conserva filtros de otra consulta");

  await page.goto(listUrl.href);
  await page.getByRole("link", { name: "Nueva orden", exact: true }).click();
  await page.waitForURL(url => url.pathname === path + "/nueva" && keepsContext(url));
  assert(matchesList(new URL(await listLink.getAttribute("href"), base)), "El alta pierde los filtros del listado");
  await page.getByRole("combobox", { name: "Proveedor", exact: true }).selectOption({ index: 1 });
  await page.getByRole("combobox", { name: "Almacén", exact: true }).selectOption({ index: 1 });
  await page.getByRole("button", { name: "Variante", exact: true }).press("Enter");
  await page.getByRole("option").filter({ hasText: "DEMO-CAF-500-A" }).click();
  await page.getByRole("spinbutton", { name: "Cantidad", exact: true }).fill("1");
  await page.getByRole("button", { name: "Crear borrador", exact: true }).click();
  await page.waitForURL(url => url.pathname.startsWith(path + "/") &&
    url.pathname !== path + "/nueva" && keepsContext(url));
  await page.getByRole("heading", { name: /^PO-/ }).waitFor();
  await listLink.click();
  await page.waitForURL(matchesList);
  await page.getByText("Página 2", { exact: true }).waitFor();

  const emptyPage = new URL(listUrl);
  emptyPage.searchParams.set("page", "3");
  await page.goto(emptyPage.href);
  await page.getByRole("status").filter({ hasText: "No hay órdenes en esta página." }).waitFor();
  await page.getByRole("link", { name: "Volver a la primera página", exact: true }).press("Enter");
  await page.waitForURL(url => url.pathname === path && url.searchParams.get("q") === "PO" &&
    url.searchParams.get("status") === "received" && !url.searchParams.has("page") && url.hash === "#ordenes");
  return "Filtros y página conservados en el detalle, recepciones y alta de una orden";
}
