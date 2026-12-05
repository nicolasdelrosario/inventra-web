/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar la exportación durante una consulta.");
  }
  const session = await page.request.get(origin + "/api/v1/auth/me");
  if (!session.ok() || !(await session.json()).isDemo) {
    throw new Error("La prueba requiere una sesión de demo.");
  }
  page.setDefaultTimeout(12000);
  const path = "/dashboard/inventario/productos";
  const bottle = "Botella reutilizable";
  const coffee = "Café Andino 500 g";
  const table = page.getByRole("table", { name: "Productos", exact: true });
  const cell = (name) => table.getByRole("cell", { name, exact: true });
  const menu = page.getByRole("button", { name: "Exportar", exact: true });
  const updating = page.getByRole("button", { name: "Actualizando resultados…", exact: true });
  const allResults = page.getByRole("menuitem", { name: /Todos los resultados/ });

  async function withHeldNavigation(matches, exercise) {
    let release;
    const hold = new Promise((resolve) => { release = resolve; });
    await page.route(matches, async (route) => {
      if (route.request().method() === "GET") await hold;
      await route.continue();
    });
    try {
      await exercise(async () => {
        await page.waitForURL(matches);
        if (!await updating.isDisabled()) throw new Error("La exportación sigue activa durante la navegación.");
      });
    } finally {
      release();
      await page.unrouteAll({ behavior: "wait" });
    }
  }

  async function exportCsv(choice) {
    await menu.press("Enter");
    const event = page.waitForEvent("download");
    await page.getByRole("menuitem", { name: choice }).press("Enter");
    const file = await event;
    let contents = "";
    for await (const chunk of await file.createReadStream()) contents += chunk.toString();
    return { filename: file.suggestedFilename(), contents };
  }

  await page.setViewportSize({ width: 1536, height: 900 });
  await page.goto(origin + path + "?name=Botella");
  await cell(bottle).waitFor();
  await withHeldNavigation((url) => url.pathname === path && url.searchParams.get("name") === "Café", async (waitForUpdate) => {
    const name = page.getByRole("textbox", { name: "Nombre", exact: true });
    await name.fill("Caf");
    await name.fill("Café");
    await updating.press("Enter");
    if (await allResults.isVisible()) throw new Error("Se abrió el menú con un filtro pendiente.");
    await waitForUpdate();
    if (!(await cell(bottle).isVisible())) throw new Error("La prueba requiere las filas anteriores durante la espera.");
  });
  await cell(coffee).waitFor();
  const filtered = await exportCsv(/Todos los resultados/);
  if (!filtered.contents.includes(coffee) || filtered.contents.includes(bottle)) {
    throw new Error("El CSV no corresponde al filtro aplicado.");
  }

  const advancedFilter = new URLSearchParams({
    filterFlag: "advancedFilters",
    filters: JSON.stringify([{
      id: "name", variant: "text", operator: "iLike", value: "Botella", filterId: "nombre",
    }]),
  });
  await page.goto(origin + path + "?" + advancedFilter);
  await cell(bottle).waitFor();
  await withHeldNavigation((url) =>
    url.pathname === path && JSON.parse(url.searchParams.get("filters") ?? "[]")[0]?.value === "Café",
  async (waitForUpdate) => {
    await page.getByRole("button", { name: "Filtros 1", exact: true }).press("Enter");
    await page.getByRole("textbox", { name: "Nombre valor de filtro", exact: true }).fill("Café");
    await page.keyboard.press("Escape");
    await waitForUpdate();
  });
  await cell(coffee).waitFor();
  await menu.waitFor();

  const pagination = new URLSearchParams({
    perPage: "1",
    sort: JSON.stringify([{ id: "name", desc: false }]),
  });
  await page.goto(origin + path + "?" + pagination);
  await cell(bottle).waitFor();
  await table.getByRole("checkbox", { name: "Seleccionar fila", exact: true }).check();
  await withHeldNavigation((url) => url.pathname === path && url.searchParams.get("page") === "2", async (waitForUpdate) => {
    const next = page.getByRole("button", { name: "Ir a la página siguiente", exact: true });
    await next.press("Enter");
    await waitForUpdate();
    const selection = page.getByRole("toolbar", { name: "Acciones de selección" });
    if (!await selection.getByRole("button", { name: "Actualizando…", exact: true }).isDisabled()) {
      throw new Error("La barra de selección permite descargar durante un cambio de página.");
    }
    await updating.press("Enter");
    if (await page.getByRole("menuitem", { name: "Página actual", exact: true }).isVisible()) {
      throw new Error("El menú se abrió con la página todavía pendiente.");
    }
  });
  await cell(coffee).waitFor();
  const secondPage = await exportCsv(/^Página actual$/);
  if (secondPage.filename !== "products-pagina-2.csv" || !secondPage.contents.includes(coffee) || secondPage.contents.includes(bottle)) {
    throw new Error("El archivo de la página 2 debe contener sus propias filas.");
  }

  const lookup = await page.request.get(origin + "/api/v1/products/options?q=DEMO-CAF-500");
  if (!lookup.ok()) throw new Error("No se pudo cargar el catálogo de la demo.");
  const product = (await lookup.json()).find(({ sku }) => sku === "DEMO-CAF-500");
  if (!product) throw new Error("Falta el café en el catálogo de la demo.");
  const detail = path + "/" + product.id;
  await page.goto(origin + detail);
  const variants = page.getByRole("region", { name: "Variantes", exact: true });
  const options = page.getByRole("region", { name: "Opciones", exact: true });
  await withHeldNavigation((url) =>
    url.pathname === detail && url.searchParams.get("variants.filterFlag") === "advancedFilters",
  async (waitForUpdate) => {
    await variants.getByRole("radio", { name: "Filtros avanzados", exact: true }).press("Enter");
    await waitForUpdate();
    if (!await options.getByRole("button", { name: "Exportar", exact: true }).isEnabled()) {
      throw new Error("El cambio de modo en Variantes bloqueó la exportación de Opciones.");
    }
  });
  await variants.getByRole("button", { name: "Exportar", exact: true }).waitFor();

  return "Filtro en espera, página pendiente, descargas correctas y tablas independientes verificados.";
}
