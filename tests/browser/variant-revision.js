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

  const productInput = {
    name: "Producto simple con edición pendiente", sku: `VAR-REV-${crypto.randomUUID()}`,
    hasVariants: false, hasLots: false, minStock: 0, maxStock: 0,
    costPriceCents: 400, salePriceCents: 800, isActive: true,
  };
  const product = await read(await page.request.post(`${api}/products`, { data: productInput }));
  const variantsUrl = `${api}/product-variants/${product.id}`;
  const [standard] = await read(await page.request.get(variantsUrl));
  const variantUrl = `${api}/product-variants/${standard.id}`;
  const detailsUrl = `${origin}/dashboard/inventario/productos/${product.id}#variantes`;
  const table = (tab) => tab.getByRole("table", { name: "Variantes del producto", exact: true });
  const editor = (tab) => tab.getByRole("dialog", { name: "Editar variante", exact: true });
  const name = (sheet) => sheet.getByRole("textbox", { name: "Nombre", exact: true });
  const save = (sheet) => sheet.getByRole("button", { name: "Guardar", exact: true });
  const open = async (tab, variantName, sku) => {
    await table(tab).getByRole("button", { name: `Acciones para ${variantName}, ${sku}`, exact: true }).press("Enter");
    await tab.getByRole("menuitem", { name: "Editar", exact: true }).press("Enter");
    await name(editor(tab)).waitFor();
    await save(editor(tab)).and(tab.locator('[type="submit"]:not([aria-disabled="true"])')).waitFor();
  };
  const waitForSave = (tab) => tab.waitForResponse((response) =>
    response.url() === variantUrl && response.request().method() === "PATCH");

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(detailsUrl);
  await open(page, standard.name, standard.sku);
  const draft = "Nombre escrito antes del cambio de precios";
  await name(editor(page)).fill(draft);
  const changed = { ...productInput, sku: `${productInput.sku}-NUEVO`, costPriceCents: 950, salePriceCents: 1435 };
  await read(await page.request.patch(`${api}/products/${product.id}`, { data: changed }));
  const [saved] = await read(await page.request.get(variantsUrl));
  if (saved.id !== standard.id || saved.sku !== changed.sku || saved.costPriceCents !== changed.costPriceCents) {
    throw new Error("El producto no actualizó sus valores compartidos.");
  }

  const saving = waitForSave(page);
  await save(editor(page)).press("Enter");
  const rejected = await saving;
  if (rejected.status() !== 409) throw new Error(`La variante anterior recibió HTTP ${rejected.status()} en vez de 409.`);
  if (rejected.request().postDataJSON().expectedUpdatedAt !== standard.updatedAt ||
      (await rejected.json()).code !== "PRODUCT_VARIANT_REVISION_CONFLICT") {
    throw new Error("No se identificó la revisión abierta de la variante.");
  }
  const sheet = editor(page);
  const recovery = sheet.getByRole("link", { name: "Abrir variantes guardadas en otra pestaña", exact: true });
  await sheet.getByRole("alert").filter({ hasText: "Tus cambios siguen en el formulario." }).waitFor();
  if (!await sheet.evaluate((node) => Math.abs(node.offsetWidth - window.innerWidth) <= 1 && node.scrollWidth === node.clientWidth)) {
    throw new Error("La hoja no aprovecha el ancho móvil o requiere desplazamiento horizontal.");
  }
  if (await name(sheet).inputValue() !== draft || await save(sheet).getAttribute("aria-disabled") !== "true" ||
      !await recovery.evaluate((node) => node === document.activeElement)) {
    throw new Error("El conflicto perdió el borrador, el bloqueo de envío o el foco de recuperación.");
  }
  const malformed = await page.request.patch(variantUrl, {
    data: { ...rejected.request().postDataJSON(), expectedUpdatedAt: "revisión inválida" },
  });
  if (malformed.status() !== 422) throw new Error("La API aceptó una revisión con formato inválido.");

  const reapplied = "Nombre guardado tras la comparación";
  const opening = page.context().waitForEvent("page");
  await recovery.press("Enter");
  const current = await opening;
  try {
    await table(current).getByRole("cell", { name: changed.sku, exact: true }).waitFor();
    if (current.url() !== detailsUrl) throw new Error("El enlace no abrió la sección Variantes.");
    await open(current, saved.name, saved.sku);
    if (await editor(current).getByRole("textbox", { name: "Precio de costo (S/)", exact: true }).inputValue() !== "9.50") {
      throw new Error("Se sobrescribió el costo guardado desde el producto.");
    }
    await name(editor(current)).fill(reapplied);
    const applying = waitForSave(current);
    await save(editor(current)).press("Enter");
    const accepted = await applying;
    if (accepted.request().postDataJSON().expectedUpdatedAt !== saved.updatedAt || (await read(accepted)).name !== reapplied) {
      throw new Error("La edición desde la revisión actual no se guardó.");
    }
    if (await name(sheet).inputValue() !== draft) throw new Error("El borrador se perdió al abrir la comparación.");
  } finally {
    await current.close();
  }
  await sheet.getByRole("button", { name: "Cancelar", exact: true }).press("Enter");
  await sheet.waitFor({ state: "hidden" });
  await open(page, reapplied, changed.sku);
  if (await name(editor(page)).inputValue() !== reapplied || await editor(page).getByRole("alert").count()) {
    throw new Error("La hoja no cargó la variante actual al volver a abrirla.");
  }
  return "Precios de Estándar, borrador, foco y reapertura verificados a 320 px.";
}
