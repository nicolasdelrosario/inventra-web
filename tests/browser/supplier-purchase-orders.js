/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const supplierUrl = new URL(page.url());
  const supplierId = /^\/dashboard\/proveedores\/([^/]+)$/.exec(supplierUrl.pathname)?.[1];
  if (!["127.0.0.1", "localhost"].includes(supplierUrl.hostname) || !supplierId) {
    throw new Error("Abre la ficha de un proveedor de demo local con más de 20 órdenes y otro proveedor homónimo con la orden PO-HOMONIMO-PRUEBA");
  }
  const assert = (condition, message) => {
    if (!condition) throw new Error(message);
  };
  const listPath = "/dashboard/operaciones/ordenes";
  const hasSupplier = url => url.searchParams.get("supplierId") === supplierId;
  const scopedList = url => url.pathname === listPath && hasSupplier(url);
  const rows = page.getByRole("list", { name: "Órdenes encontradas" });

  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto(supplierUrl.href);
  await page.getByText(/Estás en una demo temporal/).waitFor();
  const supplierName = await page.getByRole("heading", { level: 1 }).innerText();
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "La ficha se desborda en móvil");
  await page.getByRole("link", { name: "Ver órdenes de compra", exact: true }).press("Enter");
  await page.waitForURL(scopedList);
  const supplierLink = page.getByRole("link", { name: supplierName, exact: true });
  assert(await supplierLink.getAttribute("href") === supplierUrl.pathname, "El historial apunta a otro proveedor");
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "El historial se desborda en móvil");

  await page.getByRole("link", { name: "Siguiente", exact: true }).click();
  const secondPage = url => scopedList(url) && url.searchParams.get("page") === "2";
  await page.waitForURL(secondPage);
  await rows.getByRole("link").first().press("Enter");
  await page.waitForURL(url => url.pathname.startsWith(listPath + "/") && hasSupplier(url));
  const orderHeader = page.locator("header").filter({ has: page.getByRole("heading", { level: 1 }) });
  await orderHeader.getByRole("link", { name: "Órdenes de compra", exact: true }).press("Enter");
  await page.waitForURL(secondPage);
  await page.getByText("Página 2", { exact: true }).waitFor();

  const filters = page.getByRole("form", { name: "Filtrar órdenes" });
  const namesakeOrder = "PO-HOMONIMO-PRUEBA";
  await filters.getByRole("searchbox", { name: "Número o proveedor" }).fill(namesakeOrder);
  await filters.getByRole("combobox", { name: "Estado" }).selectOption("received");
  await filters.getByRole("button", { name: "Filtrar", exact: true }).click();
  await page.waitForURL(url => scopedList(url) && url.searchParams.get("q") === namesakeOrder &&
    url.searchParams.get("status") === "received" && !url.searchParams.has("page"));
  await page.getByText("No se encontraron órdenes con estos filtros.", { exact: true }).waitFor();
  await filters.getByRole("link", { name: "Limpiar", exact: true }).click();
  await page.waitForURL(url => scopedList(url) && !url.searchParams.has("q") && !url.searchParams.has("status"));
  await rows.waitFor();
  await page.getByRole("link", { name: "Ver todas las órdenes", exact: true }).click();
  await page.waitForURL(url => url.pathname === listPath && url.search === "");
  await rows.getByRole("link").filter({ hasText: namesakeOrder }).waitFor();
  return "Historial exacto, paginación, regreso y filtros de proveedor verificados";
}
