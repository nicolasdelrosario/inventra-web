/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const { hostname, origin } = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(hostname)) throw new Error("Abre una demo local de Inventra.");
  const api = `${origin}/api/v1`;
  async function read(response) {
    if (!response.ok()) throw new Error(`HTTP ${response.status()} de ${response.url()}: ${await response.text()}`);
    return response.json();
  }
  if (!(await read(await page.request.get(`${api}/auth/me`))).isDemo) throw new Error("La prueba requiere una demo.");
  const sku = `PEND-${crypto.randomUUID()}`;
  const product = await read(await page.request.post(`${api}/products`, { data: {
    name: "Producto con variantes pendientes", sku, hasVariants: true, hasLots: false,
    minStock: 0, maxStock: 0, costPriceCents: 250, salePriceCents: 550, isActive: true,
  } }));
  const optionPath = `${api}/product-options/${product.id}`;
  const colors = await read(await page.request.post(optionPath, { data: { name: "Color", values: ["Rojo", "Azul"] } }));
  const sizes = await read(await page.request.post(optionPath, { data: { name: "Talla", values: ["S", "M"] } }));
  const red = colors.values.find(({ value }) => value === "Rojo").id;
  const small = sizes.values.find(({ value }) => value === "S").id;
  const medium = sizes.values.find(({ value }) => value === "M").id;
  const variantsUrl = `${api}/product-variants/${product.id}`;
  const generation = `${variantsUrl}/generate`;
  const manual = (name, code, optionValueIds, isActive) => page.request.post(variantsUrl, { data: {
    name, sku: code, optionValueIds, costPriceCents: 250, salePriceCents: 550, isActive,
  } }).then(read);
  await manual("Rojo pequeño con otro SKU", `${sku}-INACTIVO`, [small, red], false);

  let requested = 0;
  page.on("request", (request) => {
    if (request.url() === generation && request.method() === "GET") requested++;
  });
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(`${origin}/dashboard/inventario/productos/${product.id}?variants.sku=ninguna-coincidencia#variantes`);
  const heading = page.getByRole("button", { name: "Generar variantes", exact: true });
  await heading.waitFor();
  await page.getByRole("region", { name: "Variantes", exact: true }).getByText("Sin resultados.", { exact: true }).waitFor();
  if (requested) throw new Error("La vista previa se consultó antes de abrir el diálogo.");

  let releasePreview;
  const delayedFailure = new Promise((resolve) => { releasePreview = resolve; });
  await page.route(generation, async (route) => {
    await delayedFailure;
    await route.fulfill({ status: 503, json: { message: "La consulta falló temporalmente." } });
  }, { times: 1 });
  const generator = page.getByRole("dialog", { name: "Generar variantes", exact: true });
  const input = (combination) => generator.getByRole("textbox", { name: `SKU para ${combination}`, exact: true });
  const save = generator.getByRole("button", { name: "Generar", exact: true });
  const refresh = generator.getByRole("button", { name: "Actualizar combinaciones", exact: true });
  await heading.press("Enter");
  await generator.getByRole("status").filter({ hasText: "Cargando combinaciones" }).waitFor();
  releasePreview();
  await generator.getByText("La consulta falló temporalmente.", { exact: true }).waitFor();
  await refresh.press("Enter");
  await input("Azul / M").waitFor();
  if (await generator.getByRole("textbox").count() !== 3 || await input("Rojo / S").count()) {
    throw new Error("La vista previa volvió a ofrecer una variante inactiva con otro SKU.");
  }
  if (!await input("Azul / M").evaluate((field) => field.getBoundingClientRect().width > window.innerWidth * 0.75)) {
    throw new Error("El campo de SKU no aprovecha el ancho móvil.");
  }

  const editedSku = `${sku}-REVISADO`;
  await input("Azul / M").fill(editedSku);
  await manual("Rojo mediano agregado en otra sesión", `${sku}-OTRO`, [red, medium], true);
  const saving = () => page.waitForResponse((response) => response.url() === generation && response.request().method() === "POST");
  const submitting = saving();
  await save.press("Enter");
  const rejected = await submitting;
  if (rejected.status() !== 409 || (await rejected.json()).code !== "PRODUCT_VARIANT_COMBINATION_CONFLICT" ||
      rejected.request().postDataJSON().onlyMissingCombinations !== true) {
    throw new Error("La generación no rechazó la combinación guardada en otra sesión.");
  }
  await generator.getByRole("alert").filter({ hasText: "Una o más combinaciones ya tienen una variante" }).waitFor();
  if (await generator.getByText("Se generarán 3 variantes", { exact: true }).count()) {
    throw new Error("La vista previa anuncia una cantidad anterior después del conflicto.");
  }
  if (!await refresh.evaluate((button) => button === document.activeElement)) throw new Error("La recuperación perdió el foco del teclado.");
  const variantList = () => page.request.get(variantsUrl + "?includeInactive=true").then(read);
  if ((await variantList()).length !== 2 || await input("Azul / M").inputValue() !== editedSku) {
    throw new Error("El rechazo guardó filas parciales o perdió el SKU corregido.");
  }
  await refresh.press("Enter");
  await input("Rojo / M").waitFor({ state: "detached" });
  if (await input("Azul / M").inputValue() !== editedSku || await generator.getByRole("textbox").count() !== 2) {
    throw new Error("La actualización perdió una combinación pendiente o el SKU editado.");
  }
  const generating = saving();
  await save.press("Enter");
  const created = await read(await generating);
  if (created.length !== 2 || !created.some(({ sku }) => sku === editedSku) || (await variantList()).length !== 4) {
    throw new Error("La generación guardó un conjunto distinto de las combinaciones pendientes.");
  }
  await generator.waitFor({ state: "hidden" });
  await heading.press("Enter");
  await generator.getByText("Todas las combinaciones ya tienen una variante.", { exact: true }).waitFor();
  if (!await save.isDisabled()) throw new Error("El diálogo permitió generar después de completar el catálogo.");
  return "Carga, concurrencia, SKU conservado y combinaciones completas verificados a 320 px.";
}
