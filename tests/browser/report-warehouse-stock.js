/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) throw new Error("Abre una demo local.");
  const api = origin + "/api/v1/";
  const session = await page.request.get(api + "auth/me");
  if (!session.ok() || !(await session.json()).isDemo) throw new Error("La prueba requiere una demo.");
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const balanceResponse = await page.request.get(api + "stocks");
  assert(balanceResponse.ok(), "Falta la lista de posiciones de stock.");
  const bottle = (await balanceResponse.json()).find(row => row.productSku === "DEMO-BOT-750");
  assert(bottle, "Falta la posición de botella de la demo.");
  const { productId, variantId, warehouseId, warehouseName, quantity } = bottle;
  if (quantity > 0) {
    const result = await page.request.post(api + "movements", { data: {
      type: "exit", reason: "sale", warehouseOriginId: warehouseId, items: [{ productId, variantId, quantity }],
    } });
    assert(result.ok(), `No se pudo agotar la posición de prueba (${result.status()}).`);
  }

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(origin + "/dashboard");
  const comparisons = page.getByRole("region", { name: "Variantes con existencias por almacén", exact: true });
  const row = comparisons.getByRole("row").filter({ has: page.getByRole("rowheader", { name: warehouseName, exact: true }) });
  const link = row.getByRole("link");
  const expected = Number((await link.innerText()).replace(/[^0-9]/g, ""));
  assert(expected > 0, "El almacén de la demo debe conservar otra variante con existencias.");
  await link.press("Enter");
  await page.waitForURL(url => url.searchParams.get("report") === "warehouse" &&
    url.searchParams.get("warehouseId") === warehouseId && url.searchParams.get("positiveStock") === "true" &&
    url.hash === "#report-result");

  const form = page.getByRole("form", { name: "Filtros del reporte", exact: true });
  const balance = form.getByRole("combobox", { name: "Saldo", exact: true });
  const warehouse = form.getByRole("combobox", { name: "Almacén", exact: true });
  const reportType = form.getByRole("combobox", { name: "Tipo de reporte", exact: true });
  const submit = form.getByRole("button", { name: "Ver reporte", exact: true });
  await page.getByText(`Existencias físicas en ${warehouseName}`, { exact: true }).waitFor();
  assert(await balance.inputValue() === "true" && await warehouse.inputValue() === warehouseId,
    "El formulario perdió los filtros del enlace.");
  const table = page.getByRole("table", { name: "Por almacén", exact: true });
  const rows = table.locator("tbody tr");
  assert(await rows.count() === expected && !await table.getByText(bottle.productSku, { exact: true }).count(),
    "El reporte no coincide con la cifra o incluyó la posición agotada.");
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "El reporte desborda a 320 px.");

  const exportLink = page.getByRole("link", { name: "Exportar CSV", exact: true });
  const pending = page.waitForEvent("download");
  await exportLink.press("Enter");
  const file = await pending;
  let csv = "";
  for await (const chunk of await file.createReadStream()) csv += String(chunk);
  assert(file.suggestedFilename() === "warehouse.csv" && !csv.includes(bottle.productSku) &&
    csv.trimEnd().split("\n").length === expected + 1, "El CSV perdió el filtro de existencias físicas.");

  await reportType.selectOption("movements");
  await balance.waitFor({ state: "hidden" });
  assert(await form.evaluate(node => !new FormData(node).has("positiveStock")), "Movimientos envía un filtro de saldo.");
  await reportType.selectOption("stock");
  assert(await balance.inputValue() === "true", "Cambiar el tipo descartó el saldo del borrador.");
  await balance.selectOption("");
  assert(new URL(await exportLink.getAttribute("href"), origin).searchParams.get("positiveStock") === "true",
    "El CSV se adelantó al filtro sin aplicar.");
  await submit.press("Enter");
  await page.waitForURL(url => url.searchParams.get("report") === "stock" && !url.searchParams.get("positiveStock"));
  const soldOut = page.getByRole("table", { name: "Stock actual", exact: true }).getByRole("row").filter({ hasText: bottle.productSku });
  await soldOut.getByRole("cell", { name: "0", exact: true }).first().waitFor();
  return "El conteo por almacén coincide con el reporte y el CSV. Stock actual sigue mostrando saldos agotados al quitar el filtro.";
}
