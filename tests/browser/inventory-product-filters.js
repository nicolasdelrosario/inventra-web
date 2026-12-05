/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar los filtros de inventario.");
  }
  const session = await page.request.get(origin + "/api/v1/auth/me");
  if (!session.ok() || !(await session.json()).isDemo) {
    throw new Error("La prueba requiere una sesión de demo.");
  }
  const sku = "DEMO-CAF-500";
  const options = await page.request.get(origin + "/api/v1/products/options?q=" + sku);
  if (!options.ok()) throw new Error("No se pudieron consultar los productos de la demo.");
  const product = (await options.json()).find((item) => item.sku === sku);
  if (!product) throw new Error("Falta el café en el catálogo de la demo.");
  const option = page.getByRole("option", { name: `${product.name} · ${sku}`, exact: true });
  const otherProduct = "Botella reutilizable";
  const cell = (name) => page.getByRole("table").getByRole("cell", { name, exact: true }).first();
  const openButton = (name) => page.getByRole("button", { name, exact: true }).press("Enter");

  await page.setViewportSize({ width: 1536, height: 900 });
  await page.goto(origin + "/dashboard/almacenes/stock");
  await cell(otherProduct).waitFor();
  await page.getByRole("toolbar").getByRole("button", { name: "Producto", exact: true }).press("Enter");
  const search = page.getByPlaceholder("Producto", { exact: true });
  await search.fill(product.name);
  await option.waitFor();
  await search.fill(sku);
  await option.click();
  await page.waitForURL((url) => url.searchParams.get("productId") === product.id);
  await page.keyboard.press("Escape");
  await cell(otherProduct).waitFor({ state: "hidden" });
  await cell(product.name).waitFor();

  await openButton("Exportar");
  const pendingDownload = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: /Todos los resultados/ }).press("Enter");
  const download = await pendingDownload;
  let csv = "";
  for await (const chunk of await download.createReadStream()) csv += chunk.toString();
  if (!csv.includes(product.name) || csv.includes(otherProduct)) {
    throw new Error("El CSV debe respetar el filtro de producto.");
  }

  const hasAdvancedProduct = (url) =>
    JSON.parse(url.searchParams.get("filters") ?? "[]").some(
      (filter) => filter.id === "productId" && Array.isArray(filter.value) &&
        filter.value.length === 1 && filter.value[0] === product.id
    );
  const advanced = new URLSearchParams({
    filterFlag: "advancedFilters",
    filters: JSON.stringify([{
      id: "productId", variant: "multiSelect", operator: "inArray", value: [], filterId: "producto",
    }]),
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin + "/dashboard/almacenes/lotes?" + advanced);
  await openButton("Filtros 1");
  await openButton("Producto valor de filtros");
  await page.getByRole("combobox", { name: "Buscar opciones para Producto", exact: true }).fill(sku);
  await option.click();
  await page.waitForURL(hasAdvancedProduct);
  await cell(product.name).waitFor();

  await page.goto(origin + "/dashboard/operaciones/kardex?filterFlag=commandFilters");
  await openButton("Abrir menú de filtros");
  await page.getByRole("option", { name: "Producto", exact: true }).click();
  await page.getByPlaceholder("Producto", { exact: true }).fill(sku);
  await option.click();
  await page.waitForURL(hasAdvancedProduct);
  await cell(otherProduct).waitFor({ state: "hidden" });
  await cell(product.name).waitFor();

  return "Búsqueda por nombre y SKU, filtros básico, avanzado y de comandos, y CSV verificados.";
}
