/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const order = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(order.hostname) || !/\/ordenes\/[0-9a-f-]{36}$/.test(order.pathname)) {
    throw new Error("Abre una orden local de prueba con al menos dos unidades pendientes sin lote");
  }

  const orderId = order.pathname.split("/").at(-1);
  const api = `${order.origin}/api/v1/purchase-orders/${orderId}/receive`;
  const receiptId = "929cdf79-5fb9-4f50-8b01-2cc6fb019eb0";
  const movementId = "e39b2ad2-b544-4e6a-819f-8aa750c4c819";
  const requests = [];
  await page.route(api, (route) => {
    requests.push(route.request().postDataJSON());
    const headers = { "x-inventra-purchase-receipt-request": orderId + ":" + requests.at(-1).idempotencyKey };
    if (requests.length === 1) {
      return route.fulfill({ status: 400, headers, json: { message: "Revisa la cantidad de la partida." } });
    }
    if (requests.length === 2 || requests.length === 6) return route.abort("failed");
    if (requests.length === 3) {
      return route.fulfill({
        status: 409,
        headers: { "x-inventra-workspace": "WORKSPACE_CHANGED" },
        json: { message: "La sesión cambió.", code: "WORKSPACE_CHANGED" },
      });
    }
    if (requests.length === 4) {
      return route.fulfill({ status: 422, json: { message: "Solicitud no validada." } });
    }
    if (requests.length === 5) {
      return route.fulfill({ status: 400, headers, json: { message: "Revisa las partidas de la recepción." } });
    }
    if (requests.length === 7) return route.fulfill({ status: 200, json: { replayed: true } });
    return route.fulfill({
      status: 200,
      json: {
        replayed: true,
        movementId,
        receipt: {
          id: receiptId,
          purchaseOrderId: orderId,
          movementId,
          idempotencyKey: requests.length === 8 ? "otra-recepción" : requests.at(-1).idempotencyKey,
        },
      },
    });
  });
  try {
    const quantity = page.getByRole("spinbutton", { name: "Cantidad recibida", exact: true }).first();
    const submit = page.getByRole("button", { name: "Registrar recepción", exact: true });
    const editableSubmit = submit.and(page.locator('button:not([disabled]):not([aria-disabled="true"])'));
    const retry = page.getByRole("button", { name: "Reintentar recepción", exact: true });
    const unconfirmed = page.getByRole("alert").filter({ hasText: "No se pudo confirmar la recepción" });
    await quantity.fill("2");
    await submit.press("Enter");
    await page.getByRole("alert").filter({ hasText: "Revisa la cantidad de la partida." }).waitFor();
    await editableSubmit.waitFor();
    if (await quantity.isDisabled() || await quantity.inputValue() !== "2") {
      throw new Error("La validación bloqueó o descartó los datos de la partida");
    }

    await submit.press("Enter");
    await unconfirmed.waitFor();
    await page.reload();
    await retry.press("Enter");
    await page.getByRole("alert").filter({ hasText: "La sesión cambió." }).waitFor();
    await page.reload();
    await retry.press("Enter");
    await unconfirmed.waitFor();
    await retry.press("Enter");
    await page.getByRole("alert").filter({ hasText: "Revisa las partidas de la recepción." }).waitFor({ timeout: 5000 });
    await editableSubmit.waitFor();
    if (await quantity.isDisabled() || await quantity.inputValue() !== "2") {
      throw new Error("El conflicto no restauró los datos editables de la recepción");
    }

    await quantity.fill("1");
    await submit.press("Enter");
    await unconfirmed.waitFor();
    const confirmation = page.getByRole("status").filter({ hasText: "Recepción confirmada." });
    for (let attempt = 0; attempt < 2; attempt++) {
      await retry.press("Enter");
      await unconfirmed.waitFor();
      if (await confirmation.count()) throw new Error("Una respuesta inválida confirmó la recepción");
    }
    await retry.press("Enter");
    await confirmation.waitFor();
    await page.waitForFunction(() => document.activeElement?.textContent?.trim() === "Recepción confirmada.");
    const link = page.getByRole("link", { name: "Ver movimiento de la recepción", exact: true });
    if (await link.getAttribute("href") !== "/dashboard/operaciones/movimientos/" + movementId) {
      throw new Error("La confirmación enlaza otro movimiento");
    }
    if (requests.length !== 9 || new Set([requests[0], requests[1], requests[5]].map(({ idempotencyKey }) => idempotencyKey)).size !== 3 ||
      requests.slice(2, 5).some((request) => JSON.stringify(requests[1]) !== JSON.stringify(request)) ||
      requests[5].items[0].quantity !== 1 ||
      requests.slice(6).some((request) => JSON.stringify(requests[5]) !== JSON.stringify(request))) {
      throw new Error("Las claves y cantidades no se conservaron durante la recuperación");
    }
  } finally {
    await page.unroute(api);
  }
  return "Conflictos, conservación de la clave y confirmación del movimiento verificados";
}
