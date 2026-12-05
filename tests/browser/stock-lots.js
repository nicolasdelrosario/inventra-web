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
  const stockPath = "/dashboard/almacenes/stock";
  const lotsPath = "/dashboard/almacenes/lotes";
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(new URL(stockPath, base).href);

  const stock = page.getByRole("table", { name: "Control de stock", exact: true });
  const untracked = stock.getByRole("row").filter({ hasText: "Botella reutilizable" });
  await untracked.getByRole("button", { name: /^Acciones de stock de / }).click();
  const lotLink = page.getByRole("menuitem", { name: "Ver lotes", exact: true });
  assert(await lotLink.count() === 0, "Se ofrece consultar lotes de un producto sin seguimiento");
  await page.keyboard.press("Escape");
  const coffee = stock.getByRole("row").filter({ hasText: "Café Andino" })
    .filter({ has: page.getByRole("cell", { name: "Almacén Central", exact: true }) });
  await coffee.getByRole("button", { name: /Acciones de stock de Café Andino.*Almacén Central/ }).press("Enter");
  await lotLink.press("Enter");
  await page.waitForURL(url => url.pathname === lotsPath && url.searchParams.has("stockId"));
  const scopedUrl = new URL(page.url());
  const stockId = scopedUrl.searchParams.get("stockId");
  await page.getByText("Café Andino 500 g · Bolsa 500 g · Almacén Central", { exact: true }).waitFor();

  const lots = page.getByRole("table", { name: "Lotes", exact: true });
  const central = lots.getByRole("cell", { name: "Almacén Central", exact: true });
  const other = lots.getByRole("cell", { name: "Tienda Miraflores", exact: true });
  await central.waitFor();
  assert(await other.count() === 0, "Se incluyeron lotes de otro almacén");
  await page.getByText("Filtros por comandos", { exact: true }).click();
  await page.waitForURL(url => url.searchParams.get("filterFlag") === "commandFilters");
  assert(new URL(page.url()).searchParams.get("stockId") === stockId, "Cambiar de modo elimina el alcance");

  await page.getByRole("button", { name: "Exportar", exact: true }).click();
  const pending = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: /Todos los resultados/ }).press("Enter");
  const file = await pending;
  const content = [];
  for await (const chunk of await file.createReadStream()) content.push(String(chunk));
  const csv = content.join("");
  assert(file.suggestedFilename() === "lots-resultados.csv" && csv.includes("DEMO-CAF-LOTE-01") &&
    csv.includes("Almacén Central") && !csv.includes("Tienda Miraflores"),
    "El CSV incluye lotes fuera de la posición");

  await page.getByRole("link", { name: "Ver posición de stock", exact: true }).click();
  await page.waitForURL(url => url.pathname === stockPath && url.searchParams.get("stockId") === stockId);
  await page.getByText("Vista filtrada por posición de stock", { exact: true }).waitFor();
  await page.goto(scopedUrl.href);
  await page.getByRole("link", { name: "Ver todos los lotes", exact: true }).click();
  await page.waitForURL(url => url.pathname === lotsPath && !url.search);
  await other.waitFor();
  return "Acceso a lotes, alcance de exportación y regreso al stock verificados";
}
