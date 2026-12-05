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
  const sku = `OPT-REV-${crypto.randomUUID()}`;
  const product = await read(await page.request.post(`${api}/products`, { data: {
    name: "Producto para verificar opciones", sku, hasVariants: true, hasLots: false, minStock: 0, maxStock: 0,
    costPriceCents: 250, salePriceCents: 550, isActive: true,
  } }));
  const optionsUrl = `${api}/product-options/${product.id}`;
  const detail = `${origin}/dashboard/inventario/productos/${product.id}#opciones`;
  const table = (tab) => tab.getByRole("table", { name: "Opciones del producto", exact: true });
  const name = (sheet) => sheet.getByRole("textbox", { name: "Nombre de la opción", exact: true });
  const value = (sheet) => sheet.getByRole("textbox", { name: "Nuevo valor", exact: true });
  const save = (sheet) => sheet.getByRole("button", { name: "Guardar", exact: true });
  const remove = (sheet, label) => sheet.getByRole("button", { name: `Quitar ${label}`, exact: true });
  const edit = async (tab, optionName) => {
    await table(tab).getByRole("button", { name: `Acciones para ${optionName}`, exact: true }).press("Enter");
    await tab.getByRole("menuitem", { name: "Editar", exact: true }).press("Enter");
    const sheet = tab.getByRole("dialog", { name: "Editar opción", exact: true });
    await name(sheet).waitFor();
    return sheet;
  };
  const withinViewport = (sheet) => sheet.evaluate((node) => Math.abs(node.offsetWidth - window.innerWidth) <= 1 &&
    [...node.querySelectorAll("form, ul")].every((element) => element.scrollWidth <= element.clientWidth + 1));

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(detail);
  await page.getByRole("button", { name: "Agregar opción", exact: true }).press("Enter");
  const create = page.getByRole("dialog", { name: "Nueva opción", exact: true });
  const createButton = create.getByRole("button", { name: "Crear", exact: true });
  await name(create).fill("Talla");
  await createButton.press("Enter");
  await create.getByRole("alert").filter({ hasText: "Agrega al menos un valor" }).waitFor();
  await page.waitForFunction(() => document.activeElement?.getAttribute("aria-invalid") === "true");
  const long = "ReferenciaDeTalla".repeat(6);
  await value(create).fill(long);
  await create.getByRole("button", { name: "Agregar valor", exact: true }).press("Enter");
  await remove(create, long).waitFor();
  if (!await withinViewport(create)) throw new Error("Un valor largo desborda la hoja.");
  await value(create).fill("  S  ");
  const creating = page.waitForResponse((response) => response.url() === optionsUrl && response.request().method() === "POST");
  await createButton.press("Enter");
  const option = await read(await creating);
  const linked = option.values.find(({ value }) => value === "S");
  if (!linked || option.values.length !== 2) throw new Error("El alta omitió el valor que quedaba escrito.");
  await create.waitFor({ state: "hidden" });
  await read(await page.request.post(`${api}/product-variants/${product.id}`, { data: {
    name: "Variante con talla", sku: `${sku}-S`, optionValueIds: [linked.id], costPriceCents: 250, salePriceCents: 550, isActive: true,
  } }));

  const optionUrl = `${api}/product-options/${option.id}`;
  const waitForSave = (tab) => tab.waitForResponse((response) => response.url() === optionUrl && response.request().method() === "PATCH");
  const current = async () => (await read(await page.request.get(optionsUrl))).find(({ id }) => id === option.id);
  const editing = await edit(page, "Talla");
  await name(editing).fill("Talla de temporada");
  await remove(editing, "S").press("Enter");
  await value(editing).fill("M");
  const trying = waitForSave(page);
  await save(editing).press("Enter");
  const inUse = await trying;
  if (inUse.status() !== 409) throw new Error("Se permitió quitar un valor usado por una variante.");
  await editing.getByRole("alert").filter({ hasText: "Conserva «S»." }).waitFor();
  await remove(editing, "M").waitFor();
  if ((await current()).name !== "Talla" || await name(editing).inputValue() !== "Talla de temporada") {
    throw new Error("El rechazo guardó cambios parciales o perdió el borrador.");
  }
  await value(editing).fill("S");
  await value(editing).press("Enter");
  await value(editing).fill("  M  ");
  const correcting = waitForSave(page);
  await save(editing).press("Enter");
  const correctedResponse = await correcting;
  const corrected = await read(correctedResponse);
  if (correctedResponse.request().postDataJSON().values.filter((value) => value === "M").length !== 1) {
    throw new Error("Repetir un valor pendiente lo duplicó en el envío.");
  }
  await editing.waitFor({ state: "hidden" });
  const stored = await current();
  if (stored.values.find(({ value }) => value === "S")?.id !== linked.id || !stored.values.some(({ value }) => value === "M")) {
    throw new Error("Se perdió un valor al corregir la edición.");
  }

  const stale = await edit(page, corrected.name);
  const draft = "Nombre escrito en la pestaña anterior";
  await name(stale).fill(draft);
  await value(stale).fill("XXL");
  const saved = await read(await page.request.patch(optionUrl, { data: {
    name: "Talla guardada en otra sesión", values: [long, "S", "M", "XL"],
  } }));
  const saving = waitForSave(page);
  await save(stale).press("Enter");
  const rejected = await saving;
  if (rejected.status() !== 409 || (await rejected.json()).code !== "PRODUCT_OPTION_REVISION_CONFLICT" ||
      rejected.request().postDataJSON().expectedUpdatedAt !== corrected.updatedAt) {
    throw new Error("Se aceptó una lista desactualizada.");
  }
  const recovery = stale.getByRole("link", { name: "Abrir opciones guardadas en otra pestaña", exact: true });
  await recovery.waitFor();
  await remove(stale, "XXL").waitFor();
  if (await name(stale).inputValue() !== draft || await save(stale).getAttribute("aria-disabled") !== "true" ||
      !await recovery.evaluate((link) => link === document.activeElement)) {
    throw new Error("El conflicto perdió el borrador o el foco de recuperación.");
  }
  const opening = page.context().waitForEvent("page");
  await recovery.press("Enter");
  const compared = await opening;
  try {
    const comparedOption = await edit(compared, saved.name);
    await remove(comparedOption, "XL").waitFor();
    if (compared.url() !== detail || await remove(comparedOption, "XXL").count() || await name(stale).inputValue() !== draft) {
      throw new Error("La comparación no conservó las dos listas.");
    }
  } finally {
    await compared.close();
  }
  await stale.getByRole("button", { name: "Cancelar", exact: true }).press("Enter");
  await stale.waitFor({ state: "hidden" });
  await remove(await edit(page, saved.name), "XL").waitFor();
  return "Alta, edición, referencias y comparación por teclado verificadas a 320 px.";
}
