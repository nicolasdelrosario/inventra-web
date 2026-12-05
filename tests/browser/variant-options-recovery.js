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
  const sku = "VAR-OPTIONS-" + Date.now();
  const product = await read(await page.request.post(api + "/products", { data: {
    name: "Producto con opciones recuperables", sku, hasVariants: true, hasLots: false,
    minStock: 0, maxStock: 0, costPriceCents: 400, salePriceCents: 800, isActive: true,
  } }));
  const optionsUrl = api + "/product-options/" + product.id;
  const color = await read(await page.request.post(optionsUrl, { data: { name: "Color", values: ["Azul", "Verde"] } }));
  const variants = page.getByRole("table", { name: "Variantes del producto", exact: true });
  const variantsUrl = api + "/product-variants/" + product.id;
  const detailsUrl = origin + "/dashboard/inventario/productos/" + product.id + "#variantes";
  await page.setViewportSize({ width: 320, height: 800 });

  let variant;
  for (const creating of [true, false]) {
    if (creating) await page.goto(detailsUrl);
    else await page.reload();
    let recovering = false;
    const intercept = (route) => recovering
      ? route.continue()
      : route.fulfill({ status: 503, json: { message: "Consulta no disponible" } });
    await page.route(optionsUrl, intercept);
    const method = creating ? "POST" : "PATCH";
    const writeUrl = creating ? variantsUrl : api + "/product-variants/" + variant.id;
    const isWrite = (request) => request.method() === method && request.url() === writeUrl;
    let writes = 0;
    const countWrites = (request) => { if (isWrite(request)) writes++; };
    page.on("request", countWrites);
    try {
      if (creating) {
        await page.getByRole("button", { name: "Agregar variante", exact: true }).press("Enter");
      } else {
        await variants.getByRole("button", { name: "Acciones para " + variant.name + ", " + variant.sku, exact: true }).press("Enter");
        await page.getByRole("menuitem", { name: "Editar", exact: true }).press("Enter");
      }
      const sheet = page.getByRole("dialog", { name: creating ? "Nueva variante" : "Editar variante", exact: true });
      const name = sheet.getByRole("textbox", { name: "Nombre", exact: true });
      const submit = sheet.getByRole("button", { name: creating ? "Crear" : "Guardar", exact: true });
      const draft = creating ? "Variante azul" : "Variante verde";
      await sheet.getByRole("status").filter({ hasText: "Cargando opciones" }).waitFor({ timeout: 4000 });
      await name.fill(draft);
      if (creating) {
        await sheet.getByRole("textbox", { name: "SKU", exact: true }).fill(sku + "-COLOR");
        await sheet.getByRole("textbox", { name: "Precio de costo (S/)", exact: true }).fill("4.00");
        await sheet.getByRole("textbox", { name: "Precio de venta (S/)", exact: true }).fill("8.00");
      }
      await sheet.getByRole("alert").filter({ hasText: "No se pudieron cargar las opciones de la variante." }).waitFor({ timeout: 15000 });
      if (!await submit.isDisabled()) throw new Error("El formulario permite guardar con la consulta fallida.");
      await name.press("Enter");
      recovering = true;
      await sheet.getByRole("button", { name: "Reintentar carga de opciones", exact: true }).press("Enter");
      const selector = sheet.getByRole("combobox", { name: "Color", exact: true });
      await selector.waitFor();
      if (await name.inputValue() !== draft || writes) throw new Error("Se perdió el borrador o hubo un envío anticipado.");
      await page.keyboard.press("Tab");
      if (!await selector.evaluate((element) => element === document.activeElement)) {
        throw new Error("La navegación con Tab no continuó en el selector después del reintento.");
      }
      await selector.press("Enter");
      await page.getByRole("option", { name: creating ? "Azul" : "Verde", exact: true }).press("Enter");
      const saved = page.waitForResponse((response) => isWrite(response.request()));
      await submit.press("Enter");
      const response = await saved;
      variant = await read(response);
      const valueId = color.values.find(({ value }) => value === (creating ? "Azul" : "Verde")).id;
      if (variant.name !== draft || writes !== 1 || response.request().postDataJSON().optionValueIds[0] !== valueId) {
        throw new Error("El guardado perdió el nombre o la opción seleccionada.");
      }
      await sheet.waitFor({ state: "hidden" });
    } finally {
      page.off("request", countWrites);
      await page.unroute(optionsUrl, intercept);
    }
  }
  return "Alta, edición y recuperación de opciones a 320 px verificadas.";
}
