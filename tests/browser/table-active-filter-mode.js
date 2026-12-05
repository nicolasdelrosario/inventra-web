/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const { hostname, origin } = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(hostname)) throw new Error("Abre una demo local.");
  const api = origin + "/api/v1";
  async function get(path) {
    const response = await page.request.get(api + path);
    if (!response.ok()) throw new Error("No se pudo consultar " + path);
    return response.json();
  }
  if (!(await get("/auth/me")).isDemo) throw new Error("La prueba requiere una demo.");
  const [coffee, bottle] = await Promise.all([
    get("/products/options?q=DEMO-CAF-500").then((options) => options.find(({ sku }) => sku === "DEMO-CAF-500")),
    get("/products/options?q=Botella").then((options) => options.find(({ name }) => name === "Botella reutilizable")),
  ]);
  if (!coffee || !bottle) throw new Error("Faltan productos en la demo.");

  const list = origin + "/dashboard/inventario/productos";
  const table = page.getByRole("table", { name: "Productos", exact: true });
  const cell = (name) => table.getByRole("cell", { name, exact: true });
  const advanced = page.getByRole("radio", { name: "Filtros avanzados", exact: true });
  const invalid = { id: "oldCatalogField", variant: "text", value: "anterior", operator: "iLike", filterId: "guardado" };
  const query = new URLSearchParams({ sku: coffee.sku, filters: JSON.stringify([invalid]) });
  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto(list + "?" + query);
  await cell(coffee.name).waitFor({ timeout: 6500 });
  if (await cell(bottle.name).count()) throw new Error("El filtro básico perdió su alcance.");
  if (new URL(page.url()).searchParams.get("filters") !== query.get("filters")) {
    throw new Error("El listado descartó la regla guardada del otro modo.");
  }

  await page.getByRole("button", { name: "Exportar", exact: true }).press("Enter");
  const downloading = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: /Todos los resultados/ }).press("Enter");
  let csv = "";
  for await (const part of await (await downloading).createReadStream()) csv += part.toString();
  if (!csv.includes(coffee.sku) || csv.includes(bottle.sku)) {
    throw new Error("El CSV no aplicó exclusivamente el filtro básico.");
  }

  const valid = { id: "sku", variant: "text", value: bottle.sku, operator: "eq", filterId: "guardado" };
  query.set("filters", JSON.stringify([valid]));
  await page.goto(list + "?" + query);
  await cell(coffee.name).waitFor();
  await advanced.press("Enter");
  await page.waitForURL((url) => url.searchParams.get("filterFlag") === "advancedFilters");
  await cell(bottle.name).waitFor();
  await cell(coffee.name).waitFor({ state: "hidden" });
  await advanced.press("Enter");
  await page.waitForURL((url) => !url.searchParams.has("filterFlag"));
  await cell(coffee.name).waitFor();
  await cell(bottle.name).waitFor({ state: "hidden" });
  const restored = new URL(page.url()).searchParams;
  if (restored.get("sku") !== coffee.sku || restored.get("filters") !== query.get("filters")) {
    throw new Error("Cambiar de modo perdió la configuración guardada.");
  }
  return "Modo activo, selección restaurada y CSV comprobados a 320 px.";
}
