/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar la recepción.");
  }
  const api = origin + "/api/v1";
  async function request(path, data) {
    const response = await page.request.fetch(api + path, { method: data ? "POST" : "GET", data });
    if (!response.ok()) throw new Error(path + " devolvió " + response.status());
    return response.json();
  }
  if (!(await request("/auth/me")).isDemo) throw new Error("La prueba requiere una demo.");

  const marker = Date.now();
  const productName = "Recepción visible " + marker;
  const [warehouses, suppliers, product] = await Promise.all([
    request("/warehouses"),
    request("/suppliers"),
    request("/products", {
      name: productName, sku: "HIST-" + marker, hasLots: false, hasVariants: false,
      minStock: 0, maxStock: 0, costPriceCents: 100, salePriceCents: 200, isActive: true,
    }),
  ]);
  const [variant] = await request("/product-variants/" + product.id);
  const draft = await request("/purchase-orders", {
    supplierId: suppliers.find(({ isActive }) => isActive).id,
    warehouseId: warehouses.find(({ isActive }) => isActive).id,
    items: [{ productId: product.id, variantId: variant.id, orderedQuantity: 2, unitCostCents: 100 }],
  });
  const order = "/purchase-orders/" + draft.id;
  await request(order + "/send", { expectedUpdatedAt: draft.updatedAt });

  const detailUrl = origin + "/dashboard/operaciones/ordenes/" + draft.id;
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(detailUrl);
  const quantity = page.getByRole("spinbutton", { name: "Cantidad recibida", exact: true });
  const submit = page.getByRole("button", { name: "Registrar recepción", exact: true });
  const confirmed = page.getByRole("status").filter({ hasText: "Recepción confirmada." });
  const confirmationMovement = page.getByRole("link", { name: "Ver movimiento de la recepción", exact: true });
  const history = page.getByRole("region", { name: "Historial de recepciones", exact: true });
  const movements = history.getByRole("link", { name: "Ver movimiento", exact: true });
  const item = page.getByRole("table", { name: "Partidas de la orden", exact: true })
    .getByRole("row").filter({ hasText: productName });
  const received = item.getByRole("cell").nth(1);
  const movementHrefs = new Set();
  for (const [index, state] of ["Parcial", "Recibido"].entries()) {
    await quantity.fill("1");
    await submit.press("Enter");
    await page.getByText(state, { exact: true }).waitFor();
    await movements.nth(index).waitFor();
    const currentMovement = await confirmationMovement.getAttribute("href");
    const historyHrefs = await movements.evaluateAll((links) => links.map((link) => link.getAttribute("href")));
    movementHrefs.add(currentMovement);
    if (movementHrefs.size !== index + 1 || historyHrefs.length !== movementHrefs.size ||
      historyHrefs.some((href) => !movementHrefs.has(href))) {
      throw new Error("El historial no muestra los movimientos de ambas confirmaciones.");
    }
    if ((await received.textContent()).trim() !== "Recibidas" + (index + 1)) {
      throw new Error("La cantidad recibida quedó desactualizada.");
    }
    if (!await confirmed.evaluate((element) => document.activeElement === element) || page.url() !== detailUrl) {
      throw new Error("La actualización cambió la página o movió el foco de la confirmación.");
    }
  }
  await submit.waitFor({ state: "hidden" });
  const secondPage = await request(order + "/receipt-options?page=2");
  if (secondPage.history?.receipts.length !== 0) throw new Error("La lectura no respetó la página del historial.");
  await page.goto(detailUrl + "?recepciones=2");
  await history.getByText("No hay recepciones en esta página.", { exact: true }).waitFor();
  await history.getByRole("link", { name: "Volver al inicio del historial", exact: true }).click();
  await movements.nth(1).waitFor();
  return "Recepciones parcial y final sincronizadas, con foco, cantidades e historial paginado.";
}
