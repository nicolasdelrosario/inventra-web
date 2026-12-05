/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const { hostname, origin } = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(hostname)) throw new Error("Abre una demo local de Inventra.");
  const api = `${origin}/api/v1`;
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  async function call(method, path, data) {
    const response = await page.request.fetch(api + path, { method, data });
    assert(response.ok(), `${method} ${path} recibió HTTP ${response.status()}.`);
    if (response.status() !== 204) return response.json();
  }
  assert((await call("GET", "/auth/me")).isDemo, "La prueba requiere una demo local.");
  const [source, replacement] = (await call("GET", "/warehouses")).filter(({ isActive }) => isActive);
  assert(source && replacement, "La demo requiere dos almacenes activos.");
  const entryDestination = await call("POST", "/warehouses", { name: "Destino retirado de entrada", isActive: true });
  const stockDestination = await call("POST", "/warehouses", { name: "Destino retirado de traslado", isActive: true });
  const name = "Producto para recuperar destino";
  const sku = `DEST-${crypto.randomUUID()}`;
  const product = await call("POST", "/products", {
    name, sku, hasLots: false, hasVariants: false, isActive: true, minStock: 0, maxStock: 100,
    costPriceCents: 125, salePriceCents: 200,
  });
  const [variant] = await call("GET", "/product-variants/" + product.id);
  const position = { productId: product.id, variantId: variant.id };
  await call("POST", "/movements", {
    type: "entry", reason: "purchase", warehouseDestinationId: source.id,
    items: [{ ...position, quantity: 10, unitCostCents: 1.25 }],
  });
  await call("POST", "/stocks/adjust", { ...position, warehouseId: source.id, quantity: 10, reservedQuantity: 2 });
  const balance = (warehouseId) => call("GET", "/stocks/balance?" + new URLSearchParams({ ...position, warehouseId }));
  const movementCount = async () => (await call("GET", "/movements")).length;

  const destination = (sheet) => sheet.getByRole("combobox", { name: "Almacén destino", exact: true });
  async function chooseWarehouse(sheet, warehouse) {
    await destination(sheet).press("Enter");
    await page.getByRole("option", { name: warehouse.name, exact: true }).click();
  }
  const waitForResponse = (path) => page.waitForResponse((response) =>
    response.url() === api + path && response.request().method() === "POST");
  async function submitWithKeyboard(button) {
    const element = await button.elementHandle();
    await page.waitForFunction((control) => !control.disabled && control.getAttribute("aria-disabled") !== "true", element);
    await element.dispose();
    await button.press("Enter");
  }
  async function reject(sheet, warehouse, path, submit, header) {
    const count = await movementCount();
    await call("DELETE", "/warehouses/" + warehouse.id);
    const submitting = waitForResponse(path);
    await submitWithKeyboard(submit);
    const result = await submitting;
    const key = result.request().postDataJSON().idempotencyKey;
    assert(result.status() === 409 && result.headers()[header] === key &&
      (await result.json()).code === "MOVEMENT_WAREHOUSE_DESTINATION_UNAVAILABLE", "El servidor no identificó el destino rechazado.");
    await sheet.getByRole("alert").filter({ hasText: "El almacén destino ya no está disponible." }).waitFor();
    const element = await destination(sheet).elementHandle();
    await page.waitForFunction((control) => control === document.activeElement, element);
    await element.dispose();
    assert(await destination(sheet).getAttribute("aria-invalid") === "true" &&
      (await destination(sheet).textContent()).includes("Almacén no disponible") &&
      await submit.isDisabled(), "La hoja permitió reenviar el destino retirado o no lo identificó junto al selector.");
    assert(await movementCount() === count, "El rechazo creó un movimiento.");
    return key;
  }

  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto(origin + "/dashboard/operaciones/movimientos");
  await page.getByRole("button", { name: "Nuevo movimiento", exact: true }).press("Enter");
  const entry = page.getByRole("dialog", { name: "Registrar movimiento", exact: true });
  const register = entry.getByRole("button", { name: "Registrar", exact: true });
  const quantity = entry.getByRole("spinbutton", { name: "Cantidad", exact: true });
  const cost = entry.getByRole("spinbutton", { name: "Costo unitario (S/)", exact: true });
  const reference = entry.getByRole("textbox", { name: "Número de referencia", exact: true });
  await chooseWarehouse(entry, entryDestination);
  await entry.getByRole("button", { name: "Producto", exact: true }).click();
  await page.getByRole("combobox", { name: "Buscar producto", exact: true }).fill(sku);
  await page.getByRole("option", { name: new RegExp(name) }).click();
  await entry.getByRole("button", { name: "Variante", exact: true }).click();
  await page.getByRole("option", { name: new RegExp(variant.name) }).click();
  await quantity.fill("3");
  await cost.fill("1.25");
  await reference.fill("Entrada con destino corregido");
  const entryKey = await reject(entry, entryDestination, "/movements", register, "x-inventra-movement-key");
  assert(await quantity.inputValue() === "3" && await cost.inputValue() === "1.25" && await reference.inputValue() === "Entrada con destino corregido" &&
    (await balance(source.id)).quantity === 10, "El rechazo de entrada perdió el borrador o cambió el saldo.");
  await chooseWarehouse(entry, source);
  const registering = waitForResponse("/movements");
  await submitWithKeyboard(register);
  const savedEntry = await registering;
  assert(savedEntry.status() === 201 && savedEntry.headers()["x-inventra-movement-key"] !== entryKey,
    "La entrada corregida no se registró con otra clave.");
  await page.getByRole("dialog", { name: "Movimiento registrado", exact: true }).waitFor();
  assert((await balance(source.id)).quantity === 13, "La entrada corregida no sumó las unidades del borrador.");

  await page.goto(origin + "/dashboard/almacenes/stock?perPage=100");
  await page.getByRole("button", { name: `Acciones de stock de ${name}, ${variant.name}, ${variant.sku}, ${source.name}`, exact: true }).press("Enter");
  await page.getByRole("menuitem", { name: "Transferir", exact: true }).press("Enter");
  const transfer = page.getByRole("dialog", { name: "Transferir stock", exact: true });
  const submitTransfer = transfer.getByRole("button", { name: "Transferir", exact: true });
  const transferQuantity = transfer.getByRole("spinbutton", { name: "Cantidad a transferir", exact: true });
  await chooseWarehouse(transfer, stockDestination);
  await transferQuantity.fill("4");
  const stockKey = await reject(transfer, stockDestination, "/stocks/transfer", submitTransfer, "x-inventra-transfer-key");
  assert(await transferQuantity.inputValue() === "4" && (await balance(source.id)).quantity === 13,
    "El rechazo de traslado perdió el borrador o movió unidades.");
  await chooseWarehouse(transfer, replacement);
  const transferring = waitForResponse("/stocks/transfer");
  await submitWithKeyboard(submitTransfer);
  const savedTransfer = await transferring;
  assert(savedTransfer.status() === 204 && savedTransfer.headers()["x-inventra-transfer-key"] !== stockKey,
    "El traslado corregido no se registró con otra clave.");
  const receipt = page.getByRole("dialog", { name: "Transferencia registrada", exact: true });
  await receipt.waitFor();
  const [afterSource, afterDestination] = await Promise.all([balance(source.id), balance(replacement.id)]);
  assert(afterSource.quantity === 9 && afterSource.reservedQuantity === 2 && afterDestination.quantity === 4,
    "La corrección no conservó las reservas o transfirió un saldo distinto.");

  await receipt.getByRole("button", { name: "Cerrar", exact: true }).press("Enter");
  await receipt.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: `Acciones de stock de ${name}, ${variant.name}, ${variant.sku}, ${source.name}`, exact: true }).press("Enter");
  await page.getByRole("menuitem", { name: "Transferir", exact: true }).press("Enter");
  await chooseWarehouse(transfer, replacement);
  await transferQuantity.fill("1");
  const count = await movementCount();
  let unconfirmedKey;
  await page.route(`${api}/stocks/transfer`, async (route) => {
    const response = await route.fetch();
    if (response.status() !== 204) return route.fulfill({ response });
    unconfirmedKey = route.request().postDataJSON().idempotencyKey;
    return route.fulfill({ status: 409, json: { code: "MOVEMENT_WAREHOUSE_DESTINATION_UNAVAILABLE", message: "Rechazo sin clave confirmada" } });
  }, { times: 1 });
  await submitWithKeyboard(submitTransfer);
  const pending = page.getByRole("dialog", { name: "Confirmar transferencia", exact: true });
  await pending.getByRole("alert").filter({ hasText: "Rechazo sin clave confirmada" }).waitFor();
  assert(unconfirmedKey && await movementCount() === count + 1, "El traslado de prueba no quedó pendiente de confirmación.");
  const confirming = waitForResponse("/stocks/transfer");
  await pending.getByRole("button", { name: "Reintentar la misma transferencia", exact: true }).press("Enter");
  const confirmed = await confirming;
  assert(confirmed.status() === 204 && confirmed.headers()["x-inventra-transfer-key"] === unconfirmedKey &&
    await movementCount() === count + 1 && (await balance(replacement.id)).quantity === 5,
    "El reintento sin confirmación cambió la clave o duplicó el traslado.");
  return "Entrada y traslado recuperados por teclado, con saldos y claves verificados.";
}
