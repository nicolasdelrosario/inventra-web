/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const { hostname, origin } = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(hostname)) throw new Error("Abre una demo local.");
  const session = await page.request.get(origin + "/api/v1/auth/me");
  if (!session.ok() || !(await session.json()).isDemo) throw new Error("La prueba requiere una demo.");
  const lots = origin + "/dashboard/almacenes/lotes";
  const search = () => page.getByPlaceholder("Buscar campos...", { exact: true });
  const chooseField = async (label) => {
    await search().fill(label);
    await page.getByRole("option", { name: label, exact: true }).waitFor({ timeout: 5000 });
    await search().press("Enter");
  };
  const includesField = (key, field) => page.waitForURL((url) =>
    JSON.parse(url.searchParams.get(key) ?? "[]").some(({ id }) => id === field));
  const lotFilter = { id: "lotNumber", operator: "iLike", variant: "text", value: "DEMO", filterId: "lote" };
  await page.setViewportSize({ width: 320, height: 850 });
  await page.emulateMedia({ reducedMotion: "reduce" });

  await page.goto(lots + "?" + new URLSearchParams({
    filterFlag: "advancedFilters", filters: JSON.stringify([lotFilter]),
  }));
  await page.getByRole("button", { name: "Filtros 1", exact: true }).press("Enter");
  const filters = page.getByRole("dialog", { name: "Filtros aplicados", exact: true });
  await filters.getByRole("button", { name: "Número de lote", exact: true }).press("Enter");
  await chooseField("Almacén");
  await includesField("filters", "warehouseId");
  await filters.getByRole("button", { name: "Almacén", exact: true }).waitFor();

  await page.goto(lots + "?filterFlag=commandFilters");
  await page.getByRole("button", { name: "Abrir menú de filtros", exact: true }).press("Enter");
  await chooseField("Almacén");
  const warehouseSearch = page.getByPlaceholder("Almacén", { exact: true });
  await warehouseSearch.fill("Almacén Central");
  const warehouse = page.getByRole("option", { name: "Almacén Central", exact: true });
  await warehouse.waitFor();
  await warehouseSearch.press("Enter");
  await includesField("filters", "warehouseId");

  await page.getByRole("listitem").getByRole("button", { name: "Almacén", exact: true }).press("Enter");
  await chooseField("Número de lote");
  await includesField("filters", "lotNumber");

  await page.goto(lots + "?" + new URLSearchParams({
    sort: JSON.stringify([{ id: "lotNumber", desc: false }]),
  }));
  await page.getByRole("button", { name: "Ordenar 1", exact: true }).press("Enter");
  const sort = page.getByRole("dialog", { name: "Ordenar por", exact: true });
  await sort.getByRole("button", { name: "Número de lote", exact: true }).press("Enter");
  await chooseField("Cantidad inicial");
  await includesField("sort", "initialQuantity");
  return "Etiquetas en español verificadas al crear y cambiar filtros y al ordenar a 320 px.";
}
