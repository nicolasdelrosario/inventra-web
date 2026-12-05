/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const { hostname, origin } = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(hostname)) throw new Error("Abre una demo local.");
  const api = origin + "/api/v1";
  const session = await page.request.get(api + "/auth/me");
  if (!session.ok() || !(await session.json()).isDemo) throw new Error("La prueba requiere una demo.");
  const response = await page.request.get(api + "/warehouses");
  if (!response.ok()) throw new Error("No se pudo consultar los almacenes de la demo.");
  const central = (await response.json()).find(({ name }) => name === "Almacén Central");
  if (!central) throw new Error("Falta el almacén central de la demo.");

  const lots = origin + "/dashboard/almacenes/lotes";
  const bad = "almacen-anterior";
  const missing = "00000000-0000-4000-8000-000000000001";
  const label = "Quitar opciones no disponibles";
  const toolbar = page.getByRole("toolbar");
  const table = page.getByRole("table", { name: "Lotes", exact: true });
  const noResults = page.getByRole("main").getByText("Sin resultados.", { exact: true });
  async function removeUnavailable(search) {
    await search.fill("sin coincidencias");
    const action = page.getByRole("button", { name: label, exact: true });
    await action.waitFor({ timeout: 5000 });
    await search.press("Tab");
    if (!await action.evaluate((element) => element === document.activeElement)) {
      throw new Error("Tab no llevó el foco a la acción de recuperación.");
    }
    await page.keyboard.press("Enter");
    await action.waitFor({ state: "hidden" });
  }

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1536, height: 900 });
  await page.goto(lots + "?" + new URLSearchParams({ lotNumber: "DEMO-CAF", warehouseId: [bad, central.id, missing].join(",") }));
  await noResults.waitFor();
  await toolbar.getByRole("button", { name: /Almacén.*No disponible/ }).press("Enter");
  await removeUnavailable(page.getByPlaceholder("Almacén", { exact: true }));
  await page.waitForURL((url) => url.searchParams.get("warehouseId") === central.id && url.searchParams.get("lotNumber") === "DEMO-CAF");
  await toolbar.getByRole("button", { name: /Almacén.*Almacén Central/ }).and(page.locator(":focus")).waitFor();
  await table.getByRole("cell", { name: "Almacén Central", exact: true }).first().waitFor();

  await toolbar.getByRole("button", { name: "Exportar", exact: true }).press("Enter");
  const pending = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: /Todos los resultados/ }).press("Enter");
  let csv = "";
  for await (const part of await (await pending).createReadStream()) csv += part.toString();
  if (!csv.includes("Almacén Central") || !csv.includes("DEMO-CAF") || csv.includes(bad) || csv.includes(missing)) {
    throw new Error("El CSV perdió el filtro recuperado.");
  }

  await page.setViewportSize({ width: 320, height: 850 });
  for (const mode of ["advancedFilters", "commandFilters"]) {
    const operator = mode === "commandFilters" ? "notInArray" : "inArray";
    const textFilter = { id: "lotNumber", variant: "text", operator: "iLike", value: "DEMO", filterId: "lote" };
    const reference = { id: "warehouseId", variant: "multiSelect", operator, value: [bad, central.id, missing], filterId: "almacen" };
    await page.goto(lots + "?" + new URLSearchParams({
      filterFlag: mode, filters: JSON.stringify([reference, textFilter]),
    }));
    await noResults.waitFor();
    const advanced = mode === "advancedFilters";
    if (advanced) await page.getByRole("button", { name: "Filtros 2", exact: true }).press("Enter");
    const selector = advanced
      ? page.getByRole("button", { name: "Almacén valor de filtros", exact: true })
      : page.getByRole("button", { name: "No disponible", exact: true });
    await selector.press("Enter");
    await removeUnavailable(page.getByPlaceholder("Buscar opciones...", { exact: true }));
    await page.waitForURL((url) => {
      const filters = JSON.parse(url.searchParams.get("filters") ?? "[]");
      return filters[0]?.operator === operator && JSON.stringify(filters[0]?.value) === JSON.stringify([central.id]) &&
        filters[1]?.id === textFilter.id && filters[1]?.value === textFilter.value;
    });
    const focused = advanced ? selector : page.getByRole("button", { name: "Almacén Central", exact: true });
    await focused.and(page.locator(":focus")).waitFor();
  }

  return "Recuperación parcial, foco, operador y CSV comprobados en los tres modos.";
}
