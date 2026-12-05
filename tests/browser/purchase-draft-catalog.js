/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const { origin, hostname } = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(hostname)) throw new Error("Abre una demo local");
  await page.goto(`${origin}/dashboard/operaciones/ordenes`);
  await page.getByText(/Estás en una demo temporal/).waitFor();
  await page.setViewportSize({ width: 320, height: 900 });

  async function getFixture(response) {
    if (!response.ok()) throw new Error(`Falló la preparación de la demo (${response.status()})`);
    return response.json();
  }
  const api = `${origin}/api/v1`;
  const orders = `${api}/purchase-orders`;
  const [baseline] = await getFixture(await page.request.get(orders));
  const [replacement] = await getFixture(await page.request.get(`${orders}/variant-options`));
  if (!baseline || !replacement) throw new Error("Faltan las órdenes y variantes de la demo");
  const variantData = {
    sku: `COMPRA-PRUEBA-${Date.now()}`,
    name: "Variante de prueba de compra",
    costPriceCents: 510,
    salePriceCents: 1000,
    optionValueIds: [],
    isActive: true,
  };
  const variant = await getFixture(await page.request.post(`${api}/product-variants/${replacement.productId}`, {
    data: variantData,
  }));
  const order = await getFixture(await page.request.post(orders, {
    data: {
      supplierId: baseline.supplierId,
      warehouseId: baseline.warehouseId,
      items: [{ productId: replacement.productId, variantId: variant.id, orderedQuantity: 2, unitCostCents: 510 }],
    },
  }));

  await page.goto(`${origin}/dashboard/operaciones/ordenes/${order.id}`);
  const send = page.getByRole("button", { name: "Registrar envío", exact: true });
  const quantity = page.getByRole("spinbutton", { name: "Cantidad", exact: true });
  const notes = page.getByRole("textbox", { name: "Notas", exact: true });
  await send.and(page.locator(":enabled")).waitFor();
  await quantity.fill("3");
  await notes.fill("Conservar los cambios locales");

  await getFixture(await page.request.patch(`${api}/product-variants/${variant.id}`, {
    data: { ...variantData, isActive: false },
  }));
  await page.getByRole("button", { name: "Guardar borrador", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: variantData.sku }).waitFor();
  await page.getByText("Referencia inactiva para compras", { exact: true }).waitFor();
  await send.and(page.locator(":disabled")).waitFor();
  if ((await quantity.inputValue()) !== "3" || (await notes.inputValue()) !== "Conservar los cambios locales") {
    throw new Error("El rechazo borró los cambios locales");
  }
  const premature = await page.request.post(`${orders}/${order.id}/send`, {
    data: { expectedUpdatedAt: order.updatedAt },
  });
  if (premature.status() !== 409) throw new Error("El servicio permitió enviar la orden con una referencia inactiva");
  if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) {
    throw new Error("El detalle desborda en móvil");
  }

  await page.getByRole("button", { name: "Variante", exact: true }).press("Enter");
  const search = page.getByPlaceholder("Producto, variante o SKU", { exact: true });
  await search.fill(replacement.sku);
  await page.getByRole("option").filter({ hasText: replacement.sku }).waitFor();
  await search.press("Enter");
  await page.getByLabel("Costo unitario (S/)", { exact: true }).fill("9.13");
  await page.getByRole("button", { name: "Guardar borrador", exact: true }).click();
  await send.and(page.locator(":enabled")).waitFor();
  const saved = await getFixture(await page.request.get(`${orders}/${order.id}`));
  if (saved.items[0].variantId !== replacement.id || saved.items[0].orderedQuantity !== 3 ||
      saved.items[0].unitCostCents !== 913 || saved.notes !== "Conservar los cambios locales") {
    throw new Error("La corrección guardó referencias o importes distintos");
  }
  return "Conflicto HTTP, recuperación por teclado y persistencia verificados a 320 px";
}
