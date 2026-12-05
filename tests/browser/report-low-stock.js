/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const { hostname, origin } = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(hostname)) throw new Error("Abre una demo local de Inventra.");
  const api = origin + "/api/v1/";
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  async function call(path, data) {
    const response = data ? await page.request.post(api + path, { data }) : await page.request.get(api + path);
    assert(response.ok(), path + " recibió HTTP " + response.status());
    return response.json();
  }
  assert((await call("auth/me")).isDemo, "La prueba requiere una demo local.");
  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto(origin + "/dashboard");
  const link = page.getByRole("link", { name: "Productos con stock bajo", exact: true });
  const total = async () => Number((await link.locator("xpath=ancestor::article").locator("p").innerText()).replace(/\D/g, ""));
  const before = await total();

  const [warehouse] = (await call("warehouses")).filter(({ isActive }) => isActive);
  const suffix = crypto.randomUUID().slice(0, 8);
  const create = (name, sku) => call("products", {
    name, sku, hasVariants: false, hasLots: false, isActive: true, minStock: 5, maxStock: 100,
    costPriceCents: 125, salePriceCents: 200,
  });
  const reserved = await create("Producto con reserva parcial", "MIN-" + suffix);
  const empty = await create("Producto sin posiciones", "CERO-" + suffix);
  const [variant] = await call("product-variants/" + reserved.id);
  const position = { productId: reserved.id, variantId: variant.id };
  await call("movements", {
    type: "entry", reason: "purchase", warehouseDestinationId: warehouse.id,
    items: [{ ...position, quantity: 3, unitCostCents: 1.25 }],
  });
  await call("stocks/adjust", { ...position, warehouseId: warehouse.id, quantity: 3, reservedQuantity: 2 });
  await page.reload();
  assert(await total() === before + 2, "El resumen no contó los dos productos bajo el mínimo.");
  const shortageAlert = page.getByRole("list", { name: "Alertas activas", exact: true }).getByRole("listitem")
    .filter({ has: page.getByRole("link", { name: reserved.name, exact: true }) });
  await shortageAlert.getByText(/^Stock bajo\. 3 en existencias \(mínimo 5\)\./).waitFor();

  await link.press("Enter");
  await page.waitForURL(url => url.searchParams.get("report") === "low-stock" && url.hash === "#report-result");
  const table = page.getByRole("table", { name: "Stock bajo", exact: true });
  const physicalColumn = table.getByRole("columnheader", { name: "Cantidad física", exact: true });
  const minColumn = table.getByRole("columnheader", { name: "Mínimo global", exact: true });
  await physicalColumn.waitFor();
  await minColumn.waitFor();
  const columns = await table.getByRole("columnheader").allTextContents();
  assert(columns.length === 3 && await table.evaluate(node => node.parentElement.scrollWidth <= node.parentElement.clientWidth),
    "El producto y sus cantidades no caben juntos a 320 px.");
  for (const [product, quantity] of [[reserved, "3"], [empty, "0"]]) {
    const row = table.getByRole("row").filter({ hasText: product.sku });
    await row.getByRole("cell").first().getByText(product.sku, { exact: false }).waitFor();
    assert(await row.getByRole("cell").nth(columns.indexOf("Cantidad física")).innerText() === quantity &&
      await row.getByRole("cell").nth(columns.indexOf("Mínimo global")).innerText() === "5",
      "La tabla no mostró el saldo físico o el mínimo esperado.");
  }
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "El reporte desborda a 320 px.");
  const downloading = page.waitForEvent("download");
  await page.getByRole("link", { name: "Exportar CSV", exact: true }).press("Enter");
  const download = await downloading;
  let csv = "";
  for await (const chunk of await download.createReadStream()) csv += String(chunk);
  assert(csv.split("\n").some(row => row.includes(`"${reserved.sku}","5","3"`)) &&
    csv.split("\n").some(row => row.includes(`"${empty.sku}","5","0"`)),
    "El CSV no conservó las cantidades físicas de la tabla.");

  await table.getByRole("link", { name: `Ver stock de ${reserved.name}`, exact: true }).press("Enter");
  await page.waitForURL(url => url.searchParams.get("stockProductId") === reserved.id);
  await page.getByText(`Stock de ${reserved.name}`, { exact: true }).waitFor();
  const stockRow = page.getByRole("row").filter({ has: page.getByRole("cell", { name: reserved.name, exact: true }) });
  await stockRow.getByRole("cell", { name: "3", exact: true }).waitFor();
  await stockRow.getByRole("cell", { name: "2", exact: true }).waitFor();
  return "Resumen, alerta, reporte, CSV y posiciones coinciden con el saldo físico.";
}
