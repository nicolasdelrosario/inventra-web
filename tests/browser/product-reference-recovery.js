/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const { hostname, origin } = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(hostname)) throw new Error("Abre una demo local.");
  const api = origin + "/api/v1";
  async function read(response) {
    if (!response.ok()) throw new Error(response.status() + " de " + response.url());
    return response.json();
  }
  if (!(await read(await page.request.get(api + "/auth/me"))).isDemo) throw new Error("La prueba requiere una demo.");
  const marker = Date.now();
  const categories = api + "/categories";
  const units = api + "/units-of-measure";
  const [category, unit, replacement] = await Promise.all([
    page.request.post(categories, { data: { name: "Categoría guardada " + marker, isActive: true } }).then(read),
    page.request.post(units, { data: { name: "Unidad guardada " + marker, symbol: "ug" + marker, isActive: true } }).then(read),
    page.request.post(units, { data: { name: "Unidad nueva " + marker, symbol: "un" + marker, isActive: true } }).then(read),
  ]);
  const product = await read(await page.request.post(api + "/products", { data: {
    name: "Producto con referencias " + marker, sku: "PROD-REF-" + marker,
    categoryId: category.id, unitOfMeasureId: unit.id, hasVariants: false, hasLots: false,
    minStock: 0, maxStock: 0, costPriceCents: 400, salePriceCents: 800, isActive: true,
  } }));
  await read(await page.request.patch(categories + "/" + category.id, { data: { name: category.name, isActive: false } }));

  const allowed = new Set();
  const calls = new Map();
  const intercept = (route) => {
    const path = route.request().url();
    calls.set(path, (calls.get(path) ?? 0) + 1);
    return allowed.has(path)
      ? route.continue()
      : route.fulfill({ status: 503, json: { message: "Consulta no disponible" } });
  };
  await page.route(categories, intercept);
  await page.route(units, intercept);
  try {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(origin + "/dashboard/inventario/productos/" + product.id);
    const edit = page.getByRole("button", { name: "Editar", exact: true });
    const sheet = page.getByRole("dialog", { name: "Editar producto", exact: true });
    const categoryField = sheet.getByRole("combobox", { name: "Categoría", exact: true });
    const unitField = sheet.getByRole("combobox", { name: "Unidad de medida", exact: true });
    const name = sheet.getByRole("textbox", { name: "Nombre", exact: true });
    const error = (resource) => sheet.getByRole("alert").filter({ hasText: "No se pudieron cargar las " + resource });
    const retry = (resource) => sheet.getByRole("button", { name: "Reintentar carga de " + resource, exact: true });
    const save = async () => {
      const response = page.waitForResponse((result) => result.url() === api + "/products/" + product.id &&
        result.request().method() === "PATCH");
      await sheet.getByRole("button", { name: "Guardar", exact: true }).press("Enter");
      const saved = await read(await response);
      await sheet.waitFor({ state: "hidden" });
      return saved;
    };

    await edit.press("Enter");
    const draft = "Nombre guardado con la consulta fallida " + marker;
    await name.fill(draft);
    await error("categorías").waitFor({ timeout: 15000 });
    await error("unidades de medida").waitFor({ timeout: 15000 });
    if (!await categoryField.isDisabled() || !await unitField.isDisabled()) {
      throw new Error("Se habilitó un selector sin opciones verificadas.");
    }
    await categoryField.getByText(category.name, { exact: true }).waitFor();
    await unitField.getByText(unit.name, { exact: true }).waitFor();

    const unitCalls = calls.get(units);
    allowed.add(categories);
    await retry("categorías").press("Enter");
    await categoryField.getByText(category.name + " (no disponible)", { exact: true }).waitFor();
    await page.keyboard.press("Tab");
    if (!await categoryField.evaluate((node) => node === document.activeElement) || unitCalls !== calls.get(units) ||
      await name.inputValue() !== draft || !await unitField.isDisabled()) {
      throw new Error("El reintento de categorías perdió el foco o el borrador, o cambió la consulta de unidades.");
    }
    const kept = await save();
    if (kept.name !== draft || kept.categoryId !== category.id || kept.unitOfMeasureId !== unit.id) {
      throw new Error("Se perdió una referencia al guardar durante el fallo.");
    }
    await page.getByRole("heading", { name: draft, exact: true }).waitFor();

    await edit.press("Enter");
    await error("unidades de medida").waitFor({ timeout: 15000 });
    allowed.add(units);
    await retry("unidades de medida").press("Enter");
    await unitField.and(sheet.locator(":enabled")).waitFor();
    await unitField.press("Enter");
    await page.getByRole("option", { name: replacement.name, exact: true }).press("Enter");
    const updated = await save();
    if (updated.unitOfMeasureId !== replacement.id || updated.categoryId !== category.id || updated.name !== draft) {
      throw new Error("El cambio de unidad alteró otros datos.");
    }
  } finally {
    await page.unroute(categories, intercept);
    await page.unroute(units, intercept);
  }
  return "Consultas independientes y referencias guardadas verificadas a 320 px.";
}
