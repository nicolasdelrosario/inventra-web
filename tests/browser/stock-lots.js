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
  const api = new URL("/api/v1/", base).href;
  const read = async (path) => {
    const response = await page.request.get(api + path);
    assert(response.ok(), `No se pudo consultar ${path} (${response.status()})`);
    return response.json();
  };
  assert((await read("auth/me")).isDemo, "La prueba requiere una demo local.");
  const stockPath = "/dashboard/almacenes/stock";
  const lotsPath = "/dashboard/almacenes/lotes";
  const hydrationErrors = [];
  const recordHydrationError = (error) => {
    if (/Minified React error #418|hydration failed/i.test(error.message)) hydrationErrors.push(error.message);
  };
  page.on("pageerror", recordHydrationError);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(new URL(stockPath, base).href);

  const stock = page.getByRole("table", { name: "Control de stock", exact: true });
  const untracked = stock.getByRole("row").filter({ hasText: "Botella reutilizable" });
  await untracked.getByRole("button", { name: /^Acciones de stock de / }).click();
  const lotLink = page.getByRole("menuitem", { name: "Ver lotes", exact: true });
  const historyLink = page.getByRole("menuitem", { name: "Ver en Kardex", exact: true });
  const adjust = page.getByRole("menuitem", { name: "Ajustar", exact: true });
  assert(await lotLink.count() === 0, "Se ofrece consultar lotes de un producto sin seguimiento");
  await historyLink.waitFor();
  await adjust.waitFor();
  await page.keyboard.press("Escape");
  await historyLink.waitFor({ state: "hidden" });
  const coffee = stock.getByRole("row").filter({ hasText: "Café Andino" })
    .filter({ has: page.getByRole("cell", { name: "Almacén Central", exact: true }) });
  await coffee.getByRole("button", { name: /Acciones de stock de Café Andino.*Almacén Central/ }).press("Enter");
  await lotLink.waitFor();
  assert(await adjust.count() === 0, "Se ofrece un ajuste directo para una posición con lotes");
  const stockHistoryUrl = new URL(await historyLink.getAttribute("href"), base);
  await lotLink.press("Enter");
  await page.waitForURL(url => url.pathname === lotsPath && url.searchParams.has("stockId"));
  const scopedUrl = new URL(page.url());
  const stockId = scopedUrl.searchParams.get("stockId");
  await page.getByText("Café Andino 500 g · Bolsa 500 g · Almacén Central", { exact: true }).waitFor();
  const lotsHistory = page.getByRole("link", { name: "Ver en Kardex", exact: true });
  assert(stockHistoryUrl.pathname.endsWith("/kardex") && stockHistoryUrl.searchParams.get("stockId") === stockId &&
    new URL(await lotsHistory.getAttribute("href"), base).href === stockHistoryUrl.href,
    "Stock y Lotes deben abrir el mismo historial de la posición.");
  await lotsHistory.press("Enter");
  await page.waitForURL(url => url.href === stockHistoryUrl.href);
  await page.getByRole("main").getByText("Vista filtrada por posición de stock", { exact: true }).first().waitFor();
  await page.goto(scopedUrl.href);

  const positions = await read("stocks");
  const position = positions.find(({ id }) => id === stockId);
  const untrackedPosition = positions.find(({ productName }) => productName === "Botella reutilizable");
  assert(position && untrackedPosition, "Faltan las posiciones de la demo.");
  const untrackedResponse = await page.request.post(api + "lots", {
    data: {
      productId: untrackedPosition.productId,
      variantId: untrackedPosition.variantId,
      warehouseId: untrackedPosition.warehouseId,
      lotNumber: `DEMO-SIN-SEGUIMIENTO-${Date.now()}`,
      manufactureDate: null,
      expirationDate: null,
    },
  });
  assert(untrackedResponse.status() === 409 && /no tiene seguimiento por lotes/.test((await untrackedResponse.json()).message),
    "El alta aceptó un producto sin seguimiento o perdió el motivo del rechazo.");
  const { productId, variantId, warehouseId } = position;
  const balance = `stocks/balance?${new URLSearchParams({ productId, variantId, warehouseId })}`;
  const previous = await read(balance);

  const lots = page.getByRole("table", { name: "Lotes", exact: true });
  const central = lots.getByRole("cell", { name: "Almacén Central", exact: true });
  const other = lots.getByRole("cell", { name: "Tienda Miraflores", exact: true });
  await central.first().waitFor();
  assert(await other.count() === 0, "Se incluyeron lotes de otro almacén");
  await page.getByRole("radio", { name: "Filtros por comandos", exact: true }).click();
  await page.waitForURL(url => url.searchParams.get("filterFlag") === "commandFilters");
  assert(new URL(page.url()).searchParams.get("stockId") === stockId, "Cambiar de modo elimina el alcance");

  await page.setViewportSize({ width: 320, height: 780 });
  await page.getByRole("button", { name: "Crear lote", exact: true }).press("Enter");
  const create = page.getByRole("dialog", { name: "Crear lote", exact: true });
  await create.getByText("Café Andino 500 g · Bolsa 500 g (DEMO-CAF-500-A) · Almacén Central", { exact: true }).waitFor();
  assert(await create.getByRole("combobox").count() === 0 &&
    await create.getByRole("button", { name: /^(Producto|Variante)$/ }).count() === 0,
    "El alta vuelve a pedir la posición.");
  assert(await create.evaluate((element) => element.scrollWidth <= element.clientWidth), "La hoja desborda en móvil.");
  const lotNumber = `DEMO-LOTE-POS-${Date.now()}`;
  await create.getByRole("textbox", { name: "Número de lote", exact: true }).fill(lotNumber);
  const creating = page.waitForResponse((response) => response.url() === api + "lots" && response.request().method() === "POST");
  await create.getByRole("button", { name: "Crear", exact: true }).press("Enter");
  const created = await creating;
  assert(created.status() === 201, "No se creó el lote desde la posición.");
  const lot = await created.json();
  assert(lot.productId === productId && lot.variantId === variantId && lot.warehouseId === warehouseId,
    "El lote se creó fuera de la posición.");
  assert(lot.initialQuantity === 0 && lot.currentQuantity === 0, "El alta atribuyó saldo al lote.");
  await create.waitFor({ state: "hidden" });
  await lots.getByText(lotNumber, { exact: true }).waitFor();
  assert(new URL(page.url()).searchParams.get("stockId") === stockId, "El alta perdió el alcance de la lista.");
  assert(JSON.stringify(await read(balance)) === JSON.stringify(previous), "El alta cambió el saldo de la posición.");

  await page.getByRole("button", { name: "Exportar", exact: true }).click();
  const pending = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: /Todos los resultados/ }).press("Enter");
  const file = await pending;
  const content = [];
  for await (const chunk of await file.createReadStream()) content.push(String(chunk));
  const csv = content.join("");
  assert(file.suggestedFilename() === "lots-resultados.csv" && csv.includes("DEMO-CAF-LOTE-01") && csv.includes(lotNumber) &&
    csv.includes("Almacén Central") && !csv.includes("Tienda Miraflores"),
    "El CSV incluye lotes fuera de la posición");

  await page.getByRole("link", { name: "Ver posición de stock", exact: true }).click();
  await page.waitForURL(url => url.pathname === stockPath && url.searchParams.get("stockId") === stockId);
  await page.getByText("Vista filtrada por posición de stock", { exact: true }).waitFor();
  await page.goto(new URL(`/dashboard/operaciones/kardex?lotId=${lot.id}`, base).href);
  await page.getByRole("table", { name: "Kardex", exact: true }).waitFor();
  await page.getByRole("main").getByText("Sin resultados.", { exact: true }).waitFor();
  for (const scope of ["stockId=invalid", `stockId=${untrackedPosition.id}`, `lotId=${lot.id}`]) {
    await page.goto(new URL(`${lotsPath}?${scope}`, base).href);
    await lots.waitFor();
    await page.getByRole("link", { name: "Ver todos los lotes", exact: true }).waitFor();
    assert(await page.getByRole("button", { name: /^(Crear|Nuevo) lote$/ }).count() === 0,
      "El alta sigue disponible en un alcance que no la admite.");
  }
  await page.getByRole("link", { name: "Ver todos los lotes", exact: true }).click();
  await page.waitForURL(url => url.pathname === lotsPath && !url.search);
  await other.first().waitFor();
  await page.getByRole("button", { name: "Nuevo lote", exact: true }).press("Enter");
  await create.getByRole("button", { name: "Producto", exact: true }).press("Enter");
  const productSearch = page.getByRole("combobox", { name: "Buscar producto", exact: true });
  await productSearch.fill("Botella reutilizable");
  await page.getByText("No se encontraron coincidencias.", { exact: true }).waitFor();
  const productOptions = page.waitForResponse(response => {
    const url = new URL(response.url());
    return url.pathname === "/api/v1/products/options" &&
      url.searchParams.get("hasLots") === "true" && url.searchParams.get("q") === "Café Andino";
  });
  await productSearch.fill("Café Andino");
  assert((await productOptions).ok(), "La búsqueda filtrada no respondió");
  await page.getByRole("option", { name: /Café Andino 500 g/ }).press("Enter");
  await create.getByRole("button", { name: "Variante", exact: true }).press("Enter");
  await page.getByRole("option", { name: /Bolsa 500 g/ }).press("Enter");
  await create.getByRole("combobox", { name: "Almacén", exact: true }).press("Enter");
  await page.getByRole("option", { name: "Almacén Central", exact: true }).press("Enter");
  await create.getByRole("textbox", { name: "Número de lote", exact: true }).fill(lotNumber + "-GENERAL");
  const generalCreation = page.waitForResponse(response => response.url() === api + "lots" &&
    response.request().method() === "POST");
  await create.getByRole("button", { name: "Crear", exact: true }).press("Enter");
  const generalResponse = await generalCreation;
  assert(generalResponse.status() === 201, "No se creó el lote desde la búsqueda general");
  const generalLot = await generalResponse.json();
  assert(generalLot.productId === productId && generalLot.variantId === variantId &&
    generalLot.warehouseId === warehouseId && generalLot.currentQuantity === 0,
    "El alta general perdió la posición o asignó un saldo");
  await create.waitFor({ state: "hidden" });

  await page.goto(new URL(lotsPath, base).href);
  await page.getByRole("button", { name: "Nuevo lote", exact: true }).press("Enter");
  await create.waitFor();
  page.off("pageerror", recordHydrationError);
  assert(hydrationErrors.length === 0, hydrationErrors.join("\n"));
  return "Alta general y en posición fija, saldos, Kardex y exportación verificados";
}
