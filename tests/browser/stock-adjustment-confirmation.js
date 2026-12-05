/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) throw new Error("Abre una demo local.");
  const api = new URL("/api/v1/", base).href;
  const endpoint = api + "stocks/adjust";
  const header = "x-inventra-adjustment-key";
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const read = async url => {
    const response = await page.request.get(url);
    assert(response.ok(), "Falló la consulta de la demo.");
    return response.json();
  };
  assert((await read(api + "auth/me")).isDemo, "La prueba requiere una demo local nueva.");
  const stock = (await read(api + "stocks")).find(row => row.productName === "Botella reutilizable");
  assert(stock, "Falta una posición sin lotes.");
  const position = { productId: stock.productId, variantId: stock.variantId, warehouseId: stock.warehouseId };
  const balance = () => read(api + "stocks/balance?" + new URLSearchParams(position));
  const original = await balance();
  const withoutReference = await page.request.post(endpoint, { data: {
    ...position,
    quantity: original.quantity + 3,
    reservedQuantity: original.reservedQuantity,
    idempotencyKey: "74d4258d-5972-40f0-a7c5-9ab9219750e1",
  } });
  assert(withoutReference.status() === 422 && (await balance()).quantity === original.quantity,
    "Una solicitud con clave requiere un saldo de referencia.");
  await page.setViewportSize({ width: 320, height: 820 });
  await page.goto(new URL("/dashboard/almacenes/stock?stockId=" + stock.id, base).href);
  await page.getByRole("button", { name: /^Acciones de stock de / }).press("Enter");
  await page.getByRole("menuitem", { name: "Ajustar", exact: true }).press("Enter");
  const adjustment = page.getByRole("dialog", { name: "Ajustar stock", exact: true });
  await adjustment.getByText(`Saldo actual ${original.quantity} unidades. Reservadas ${original.reservedQuantity}.`).waitFor();
  await adjustment.getByRole("spinbutton", { name: "Cantidad final", exact: true }).fill(String(original.quantity + 3));

  const requests = [];
  const capture = async route => {
    const request = route.request().postDataJSON();
    requests.push(request);
    const response = await route.fetch();
    assert(response.status() === 204 && response.headers()[header] === request.idempotencyKey,
      "La respuesta del servidor no confirmó el ajuste.");
    if (requests.length === 1) return route.abort("failed");
    if (requests.length === 2) return route.fulfill({ status: 204 });
    return route.fulfill({ response });
  };
  await page.route(endpoint, capture);
  try {
    await adjustment.getByRole("button", { name: "Ajustar", exact: true }).press("Enter");
    const pending = page.getByRole("dialog", { name: "Confirmar ajuste de stock", exact: true });
    const unknown = pending.getByRole("alert").filter({ hasText: "No se pudo confirmar el ajuste." });
    await unknown.waitFor();
    assert((await balance()).quantity === original.quantity + 3, "El primer intento no guardó el ajuste.");
    assert(await pending.getByRole("button", { name: "Conservar mis cambios", exact: true }).count() === 0,
      "La respuesta perdida se confundió con un rechazo de saldo.");
    await pending.getByRole("button", { name: "Cerrar", exact: true }).press("Enter");
    await page.reload();

    const later = await page.request.post(endpoint, { data: {
      ...position, quantity: original.quantity, reservedQuantity: original.reservedQuantity,
    } });
    assert(later.status() === 200, "No se pudo registrar el ajuste posterior.");
    await page.getByRole("button", { name: "Ajustar stock", exact: true }).press("Enter");
    await pending.waitFor();
    await pending.getByText(/Botella reutilizable/).waitFor();
    assert(await pending.evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth), "La confirmación desborda a 320 px.");
    const retry = pending.getByRole("button", { name: "Reintentar el mismo ajuste", exact: true });
    const incomplete = page.waitForResponse(response => response.url() === endpoint);
    await retry.press("Enter");
    await incomplete;
    await unknown.waitFor();
    assert(await retry.evaluate(button => button === document.activeElement), "El reintento perdió el foco.");
    await retry.press("Enter");
    await pending.waitFor({ state: "hidden" });
    await page.getByText("Stock ajustado", { exact: true }).waitFor();
    const latest = await balance();
    assert(latest.quantity === original.quantity && latest.reservedQuantity === original.reservedQuantity,
      "Confirmar el ajuste original revirtió un ajuste posterior.");
    assert(requests.length === 3 && requests.every(request => JSON.stringify(request) === JSON.stringify(requests[0])),
      "El reintento cambió los datos o la clave.");
  } finally {
    await page.unroute(endpoint, capture);
  }
}
