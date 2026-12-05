/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) {
    throw new Error("Abre una demo local de Inventra");
  }
  const assert = (condition, message) => {
    if (!condition) throw new Error(message);
  };
  const sku = "DEMO-CAF-500-A";
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(new URL("/dashboard/almacenes/stock", base).href);
  const stock = page.getByRole("table", { name: "Control de stock", exact: true });
  await stock.getByRole("columnheader", { name: "SKU de variante", exact: true }).waitFor();
  await page.getByRole("button", { name: "Filtros", exact: true }).click();
  await page.locator('input[placeholder="Buscar por SKU de variante..."]:visible').fill(sku);
  await page.waitForURL(url => url.searchParams.get("variantSku") === sku);
  await page.keyboard.press("Escape");
  await stock.getByRole("cell", { name: "Botella reutilizable", exact: true }).waitFor({ state: "hidden" });
  await stock.getByRole("cell", { name: sku, exact: true }).first().waitFor();

  await page.getByRole("button", { name: "Exportar", exact: true }).click();
  const pending = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: /Todos los resultados/ }).press("Enter");
  const file = await pending;
  const content = [];
  for await (const chunk of await file.createReadStream()) content.push(String(chunk));
  const csv = content.join("");
  assert(csv.includes('"productSku"') && csv.includes('"variantSku"') &&
    csv.includes('"' + sku + '"') && !csv.includes("DEMO-BOT-750"),
    "El CSV de stock pierde el filtro o los SKU");

  for (const report of ["stock", "warehouse", "category", "movements", "low-stock"]) {
    await page.goto(new URL("/dashboard/reportes?report=" + report, base).href);
    if (report !== "low-stock") {
      await page.getByRole("table").getByText(sku).first().waitFor();
    }
    const exportLink = page.getByRole("link", { name: "Exportar CSV", exact: true });
    const response = await page.request.get(new URL(await exportLink.getAttribute("href"), base).href);
    assert(response.ok(), "Falló la descarga del reporte " + report);
    const body = await response.text();
    const headers = body.split(String.fromCharCode(10), 1)[0];
    if (report === "low-stock") {
      assert(!headers.includes('"variantSku"'), "Stock bajo incluye un SKU de variante agregado");
    } else {
      assert(headers.endsWith('"variantSku"') && body.includes('"' + sku + '"'),
        "El reporte no identifica el SKU de variante en el CSV");
    }
  }
  return "Filtro por SKU de variante y descargas de stock y reportes verificados";
}
