/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) {
    throw new Error("Abre una instancia local con existencias y permiso para exportar reportes");
  }
  const assert = (condition, message) => {
    if (!condition) throw new Error(message);
  };
  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto(new URL("/dashboard/reportes?report=stock", base).href);
  const firstRow = page.getByRole("table", { name: "Stock actual", exact: true }).locator("tbody tr").first();
  const warehouseName = await firstRow.getByRole("cell").nth(0).innerText();
  const sku = await firstRow.getByRole("cell").nth(2).innerText();

  const form = page.getByRole("form", { name: "Filtros del reporte" });
  const type = form.getByRole("combobox", { name: "Tipo de reporte", exact: true });
  const warehouse = form.getByRole("combobox", { name: "Almacén", exact: true });
  const submit = form.getByRole("button", { name: "Ver reporte", exact: true });
  const date = form.getByLabel("Desde (UTC)", { exact: true });
  const download = page.getByRole("link", { name: "Exportar CSV", exact: true });
  const pending = form.getByRole("status").filter({ hasText: "Cambios sin aplicar" });
  const clear = form.getByRole("link", { name: "Limpiar filtros", exact: true });
  const appliedScope = page.getByLabel("Filtros aplicados", { exact: true });
  const unfiltered = page.getByRole("main").getByText("Sin filtros aplicados", { exact: true });
  const formData = () => form.evaluate(node => Object.fromEntries(new FormData(node)));

  const [warehouseId] = await warehouse.selectOption({ label: warehouseName });
  await pending.waitFor({ timeout: 5000 });
  const clearing = page.waitForURL(url => url.search === "?report=stock");
  await clear.press("Enter");
  await clearing;
  await pending.waitFor({ state: "hidden" });
  assert(await warehouse.inputValue() === "" && await appliedScope.count() === 0,
    "Limpiar filtros no restauró el formulario en el reporte con la misma URL");
  await unfiltered.waitFor();
  assert(await submit.evaluate(button => button === document.activeElement), "Limpiar filtros perdió el foco del teclado");
  await warehouse.selectOption(warehouseId);
  await unfiltered.waitFor();
  await form.getByRole("button", { name: "Producto", exact: true }).click();
  await page.getByRole("combobox", { name: "Buscar producto" }).fill(sku);
  await page.getByRole("option").filter({ hasText: sku }).click();
  const { productId } = await formData();
  assert(productId, "La opción buscada no se seleccionó");

  await type.selectOption("movements");
  await date.fill("2026-12-01");
  await type.selectOption("low-stock");
  await date.waitFor({ state: "hidden" });
  await warehouse.waitFor({ state: "hidden" });
  const lowStockData = await formData();
  assert(lowStockData.productId === productId && !("warehouseId" in lowStockData) && !("from" in lowStockData),
    "Stock bajo incluye filtros incompatibles o pierde el producto");
  await type.selectOption("movements");
  assert(await date.inputValue() === "2026-12-01" && await warehouse.inputValue() === warehouseId,
    "El cambio de tipo descartó filtros editados");

  await type.selectOption("warehouse");
  const draftExport = new URL(await download.getAttribute("href"), base);
  assert(draftExport.searchParams.get("report") === "stock" && !draftExport.searchParams.has("warehouseId"),
    "El enlace CSV se adelantó a la consulta aplicada");
  await submit.press("Enter");
  await page.waitForURL(url => url.searchParams.get("report") === "warehouse");
  const applied = new URL(page.url()).searchParams;
  assert(applied.get("productId") === productId && applied.get("warehouseId") === warehouseId && !applied.has("from") && !applied.has("page"),
    "El formulario no aplicó la primera página del tipo y los filtros elegidos");
  await page.getByRole("heading", { name: "Por almacén", exact: true }).waitFor();
  await pending.waitFor({ state: "hidden" });
  const appliedSummary = await appliedScope.innerText();
  assert(appliedSummary.includes(warehouseName) && appliedSummary.includes(sku),
    "Los resultados no muestran el producto y almacén aplicados");
  await warehouse.selectOption("");
  await pending.waitFor();
  assert(await appliedScope.innerText() === appliedSummary, "El alcance de los resultados cambió al editar el formulario");
  const exportUrl = new URL(await download.getAttribute("href"), base);
  const csv = await page.request.get(exportUrl.href);
  assert(csv.ok() && exportUrl.searchParams.get("report") === "warehouse" &&
    exportUrl.searchParams.get("productId") === productId && exportUrl.searchParams.get("warehouseId") === warehouseId &&
    (await csv.text()).includes(sku), "El CSV no coincide con los filtros aplicados");
  await warehouse.selectOption(warehouseId);
  await pending.waitFor({ state: "hidden" });

  await page.setViewportSize({ width: 1440, height: 900 });
  await type.selectOption("low-stock");
  await clear.click();
  await page.waitForURL(url => url.search === "?report=low-stock");
  await page.getByRole("heading", { name: "Stock bajo", exact: true }).waitFor();

  await page.goto(new URL(`/dashboard/reportes?report=warehouse&warehouseId=${warehouseId}&page=2147483647`, base).href);
  assert((await appliedScope.innerText()).includes(warehouseName), "La página agotada perdió el alcance aplicado");
  await page.getByRole("link", { name: "Volver a la primera página", exact: true }).press("Enter");
  await page.waitForURL(url => url.searchParams.get("warehouseId") === warehouseId &&
    !url.searchParams.has("page") && url.hash === "#report-result");
  await page.waitForFunction(() => document.activeElement?.id === "report-result");
  await page.keyboard.press("Tab");
  assert(await download.evaluate(link => document.activeElement === link),
    "El siguiente Tab dejó la región de resultados");

  await page.goto(new URL("/dashboard/reportes?report=movements&movementType=exit&from=2000-01-05&to=2000-01-07", base).href);
  await page.getByText("No hay resultados con estos filtros.", { exact: true }).waitFor();
  const utcDate = date => new Intl.DateTimeFormat("es-PE", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(date));
  const emptySummary = await appliedScope.innerText();
  assert(["Salida", "Desde (UTC)", "Hasta (UTC)", utcDate("2000-01-05"), utcDate("2000-01-07")]
    .every(value => emptySummary.includes(value)), "El reporte vacío no identifica su tipo de movimiento y sus fechas UTC");
  return "Cambios pendientes, filtros aplicados, restablecimiento, paginación y CSV verificados";
}
