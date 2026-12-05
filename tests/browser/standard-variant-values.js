/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const { hostname, origin } = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(hostname)) throw new Error("Abre una demo local de Inventra");
  const api = `${origin}/api/v1`;
  const productsPath = "/dashboard/inventario/productos";
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(origin + productsPath);
  await page.getByText(/Estás en una demo temporal/).waitFor();

  async function read(response) {
    if (!response.ok()) throw new Error(`Falló la petición de demo (${response.status()}) ${response.url()}`);
    return response.json();
  }
  const input = {
    name: "Producto simple de prueba",
    sku: `ESTANDAR-${Date.now()}`,
    hasVariants: false,
    hasLots: false,
    isActive: true,
    minStock: 0,
    maxStock: 0,
    costPriceCents: 775,
    salePriceCents: 1520,
  };
  const product = await read(await page.request.post(`${api}/products`, { data: input }));
  const variantsUrl = `${api}/product-variants/${product.id}`;
  const [standard] = await read(await page.request.get(variantsUrl));
  const [order] = await read(await page.request.get(`${api}/purchase-orders`));
  if (!standard || !order?.warehouseId) throw new Error("Falta una variante o almacén de la demo");
  const movement = await read(await page.request.post(`${api}/movements`, {
    data: {
      type: "entry",
      reason: "purchase",
      warehouseDestinationId: order.warehouseId,
      referenceNumber: `${input.sku}-ENTRADA`,
      items: [{ productId: product.id, variantId: standard.id, quantity: 2, unitCostCents: 7.75 }],
    },
  }));

  await page.goto(`${origin + productsPath}/${product.id}`);
  await page.getByRole("button", { name: "Editar", exact: true }).press("Enter");
  const edit = page.getByRole("dialog", { name: "Editar producto", exact: true });
  const changedSku = `${input.sku}-NUEVO`;
  await edit.getByRole("textbox", { name: "SKU", exact: true }).fill(changedSku);
  await edit.getByRole("textbox", { name: "Precio de costo (S/)", exact: true }).fill("19.05");
  await edit.getByRole("textbox", { name: "Precio de venta (S/)", exact: true }).fill("25.70");
  const updating = page.waitForResponse(response =>
    response.request().method() === "PATCH" && response.url() === `${api}/products/${product.id}`);
  await edit.getByRole("button", { name: "Guardar", exact: true }).press("Enter");
  await read(await updating);
  await edit.waitFor({ state: "hidden" });
  const variantTable = page.getByRole("table", { name: "Variantes del producto", exact: true });
  await variantTable.getByRole("cell", { name: changedSku, exact: true }).waitFor();

  const [updated] = await read(await page.request.get(variantsUrl));
  const entry = await read(await page.request.get(`${api}/movements/${movement.id}`));
  if (updated.id !== standard.id || updated.sku !== changedSku ||
      updated.costPriceCents !== 1905 || updated.salePriceCents !== 2570 ||
      entry.items[0].variantId !== standard.id || entry.items[0].quantity !== 2 ||
      entry.items[0].unitCostCents !== 775) {
    throw new Error("La edición sustituyó la variante, dejó valores atrasados o modificó la entrada previa");
  }

  await page.goto(origin + "/dashboard/operaciones/ordenes/nueva");
  const picker = page.getByRole("button", { name: "Variante", exact: true });
  await picker.press("Enter");
  const search = page.getByRole("combobox", { name: "Buscar variante", exact: true });
  await search.fill(changedSku);
  await page.getByRole("option").filter({ hasText: changedSku }).waitFor();
  await search.press("Enter");
  if ((await page.getByRole("textbox", { name: "Costo unitario (S/)", exact: true }).inputValue()) !== "19.05") {
    throw new Error("Compras sigue usando el costo de catálogo anterior");
  }
  return "SKU y precios compartidos actualizados en el catálogo y en Compras, con la entrada previa preservada";
}
