/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar los rangos de inventario.");
  }
  const session = await page.request.get(origin + "/api/v1/auth/me");
  if (!session.ok() || !(await session.json()).isDemo) {
    throw new Error("La prueba requiere una sesión de demo.");
  }
  const response = await page.request.get(origin + "/api/v1/lots");
  if (!response.ok()) throw new Error("No se pudieron consultar los lotes de la demo.");
  const lots = (await response.json()).sort((a, b) => a.initialQuantity - b.initialQuantity);
  const first = lots[0];
  const last = lots.at(-1);
  if (!first || !last || first.initialQuantity === last.initialQuantity) {
    throw new Error("La prueba requiere lotes con cantidades distintas.");
  }
  page.setDefaultTimeout(12000);
  const route = origin + "/dashboard/almacenes/lotes";
  const query = new URLSearchParams({
    perPage: "1",
    sort: JSON.stringify([{ id: "initialQuantity", desc: false }]),
  });
  const target = String(last.initialQuantity);
  const table = page.getByRole("table", { name: "Lotes", exact: true });
  const cell = (quantity) => table.getByRole("cell", { name: String(quantity), exact: true }).first();
  const lower = page.getByRole("spinbutton", { name: "Cantidad inicial valor mínimo del filtro", exact: true });
  const upper = page.getByRole("spinbutton", { name: "Cantidad inicial valor máximo del filtro", exact: true });
  const toolbar = page.getByRole("toolbar");

  await page.setViewportSize({ width: 1560, height: 900 });
  await page.goto(route + "?" + query);
  await cell(first.initialQuantity).waitFor();
  await toolbar.getByRole("button", { name: "Cantidad inicial", exact: true }).press("Enter");
  await lower.fill(target);
  await page.waitForURL((url) => url.searchParams.get("initialQuantity") === `${target},`);
  await cell(target).waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Exportar", exact: true }).press("Enter");
  const pendingDownload = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: /Todos los resultados/ }).press("Enter");
  const download = await pendingDownload;
  let csv = "";
  for await (const chunk of await download.createReadStream()) csv += chunk.toString();
  const [head, ...rows] = csv.trim().split(/\r?\n/);
  if (!head.includes("initialQuantity") || rows.length !== 1 || !rows[0].includes(last.lotNumber)) {
    throw new Error("El CSV debe respetar el mismo límite inferior que el listado.");
  }

  await toolbar.getByRole("button", { name: /^Cantidad inicial / }).press("Enter");
  await upper.fill("0");
  await page.waitForURL((url) => url.searchParams.get("initialQuantity") === `${target},0`);
  await page.getByRole("status").filter({ hasText: /^Sin resultados\.$/ }).waitFor();
  await lower.fill("");
  await page.waitForURL((url) => url.searchParams.get("initialQuantity") === ",0");
  await page.reload();
  await toolbar.getByRole("button", { name: /^Cantidad inicial / }).press("Enter");
  if ((await lower.inputValue()) !== "" || (await upper.inputValue()) !== "0") {
    throw new Error("La recarga debe conservar el límite cero y el extremo vacío.");
  }

  for (const mode of ["advancedFilters", "commandFilters"]) {
    const params = new URLSearchParams(query);
    params.set("filterFlag", mode);
    params.set("filters", JSON.stringify([{
      id: "initialQuantity", variant: "range", operator: "isBetween", value: ["", ""], filterId: "range",
    }]));
    await page.setViewportSize({ width: mode === "advancedFilters" ? 390 : 1560, height: 900 });
    await page.goto(route + "?" + params);
    await cell(first.initialQuantity).waitFor();
    if (mode === "advancedFilters") {
      await page.getByRole("button", { name: "Filtros 1", exact: true }).press("Enter");
    }
    await lower.fill(target);
    await page.waitForURL((url) => {
      const [filter] = JSON.parse(url.searchParams.get("filters") ?? "[]");
      return filter?.value[0] === target && filter?.value[1] === "";
    });
    await cell(target).waitFor();
  }

  await page.goto(origin + "/dashboard/inventario/productos?perPage=1");
  await toolbar.getByRole("button", { name: "Costo", exact: true }).press("Enter");
  const cost = page.getByRole("spinbutton", { name: "Costo valor mínimo del filtro (S/)", exact: true });
  await cost.fill("12.50");
  await page.waitForURL((url) => url.searchParams.get("costPriceCents") === "12.50,");
  await page.getByRole("table").getByRole("cell", { name: "Café Andino 500 g", exact: true }).waitFor();
  if (await cost.inputValue() !== "12.50") throw new Error("El control debe conservar el importe decimal escrito.");

  return "Rangos en los tres modos, coincidencias entre páginas, extremo cero, importes y CSV verificados.";
}
