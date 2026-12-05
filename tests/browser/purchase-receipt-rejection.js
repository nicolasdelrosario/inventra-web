/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) throw new Error("Abre una demo local nueva.");
  const api = new URL("/api/v1/", base).href;
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  async function request(path, data) {
    const response = data ? await page.request.post(api + path, { data }) : await page.request.get(api + path);
    assert(response.ok(), path + " devolvió " + response.status());
    return response.json();
  }
  assert((await request("auth/me")).isDemo, "La prueba requiere una demo local nueva.");
  const seed = (await request("purchase-orders")).find(({ status }) => status === "draft");
  const detail = await request("purchase-orders/" + seed.id);
  const { supplierId, warehouseId } = detail;
  const { productId, variantId, unitCostCents } = detail.items[0];
  const draft = await request("purchase-orders", {
    supplierId, warehouseId, items: [{ productId, variantId, unitCostCents, orderedQuantity: 6 }],
  });
  const order = "purchase-orders/" + draft.id;
  const receipt = order + "/receive";
  const endpoint = api + receipt;
  const balance = () => request("stocks/balance?" + new URLSearchParams({ productId, variantId, warehouseId }));
  const before = (await balance()).quantity;
  await request(order + "/send", { expectedUpdatedAt: draft.updatedAt });
  await page.setViewportSize({ width: 320, height: 820 });
  await page.goto(new URL("/dashboard/operaciones/ordenes/" + draft.id, base).href);
  const quantity = page.getByRole("spinbutton", { name: "Cantidad recibida", exact: true });
  const submit = page.getByRole("button", { name: "Registrar recepción", exact: true });
  const retry = page.getByRole("button", { name: "Reintentar recepción", exact: true });
  const unknown = page.getByRole("alert").filter({ hasText: "No se pudo confirmar la recepción" });
  const confirmation = page.getByRole("status").filter({ hasText: "Recepción confirmada." });
  const header = "x-inventra-purchase-receipt-request";
  const requests = [];
  let savedMovementId;
  let releaseResponse;
  const heldResponse = new Promise(resolve => { releaseResponse = resolve; });
  const capture = async (route) => {
    const data = route.request().postDataJSON();
    requests.push(data);
    const { length: attempt } = requests;
    const response = await route.fetch();
    assert(response.status() === 200 && response.headers()[header] === draft.id + ":" + data.idempotencyKey,
      "La respuesta de la API no identificó la solicitud.");
    const { movementId, replayed } = await response.json();
    savedMovementId ??= movementId;
    assert(movementId === savedMovementId && replayed === (attempt > 1), "La API repitió la recepción.");
    if (attempt === 3) return route.fulfill({ response });
    if (attempt === 2) await heldResponse;
    return route.fulfill({
      status: 409,
      headers: attempt === 2 ? { [header]: seed.id + ":" + data.idempotencyKey } : {},
      json: { message: "Cantidad recibida excede la cantidad pendiente" },
    });
  };
  await page.route(endpoint, capture);
  try {
    await quantity.fill("2");
    await submit.press("Enter");
    await unknown.waitFor();
    assert((await balance()).quantity === before + 2, "La primera solicitud no registró las unidades.");
    assert(await submit.count() === 0, "Un rechazo sin vínculo descartó la solicitud.");
    await page.reload();
    await retry.press("Enter");
    const busy = page.getByRole("button", { name: "Confirmando…", exact: true });
    await busy.waitFor();
    assert(await busy.evaluate(element => element === document.activeElement && element.getAttribute("aria-disabled") === "true"),
      "El botón perdió el foco o quedó disponible durante el reintento.");
    await page.keyboard.press("Enter");
    releaseResponse();
    await unknown.waitFor();
    await retry.press("Enter");
    await confirmation.waitFor();
    const movement = page.getByRole("link", { name: "Ver movimiento de la recepción", exact: true });
    assert(await movement.getAttribute("href") === "/dashboard/operaciones/movimientos/" + savedMovementId,
      "La confirmación enlaza otro movimiento.");
    assert(requests.length === 3 && requests.every(value => JSON.stringify(value) === JSON.stringify(requests[0])),
      "Cambió la solicitud pendiente o se envió más veces de lo debido.");
    assert((await balance()).quantity === before + 2 && (await request(order)).items[0].receivedQuantity === 2,
      "La recepción reintentada duplicó las unidades.");
  } finally {
    releaseResponse();
    await page.unroute(endpoint, capture);
  }
  const legacy = {
    idempotencyKey: "integración de recepción",
    items: [{ ...requests[0].items[0], quantity: 1 }],
  };
  const applied = await request(receipt, legacy);
  const replay = await request(receipt, legacy);
  assert(!applied.replayed && replay.replayed && applied.movementId === replay.movementId &&
    (await balance()).quantity === before + 3, "Cambió el contrato de las claves de texto.");
  const rejectionKey = crypto.randomUUID();
  const rejected = await page.request.post(endpoint, {
    data: { idempotencyKey: rejectionKey, items: [{ purchaseOrderItemId: crypto.randomUUID(), quantity: 1 }] },
  });
  assert(rejected.status() === 400 && rejected.headers()[header] === draft.id + ":" + rejectionKey,
    "La respuesta no identificó el rechazo de una partida inexistente.");
  const invalid = await page.request.post(endpoint, {
    data: { idempotencyKey: rejectionKey, items: [{ ...legacy.items[0], quantity: 0 }] },
  });
  assert(invalid.status() === 422 && !invalid.headers()[header],
    "La API identificó como definitivo un rechazo previo a validar la solicitud.");
}
