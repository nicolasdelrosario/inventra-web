/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const order = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(order.hostname) || !/\/ordenes\/[0-9a-f-]{36}$/.test(order.pathname)) {
    throw new Error("Abre una orden local de prueba con al menos dos unidades pendientes sin lote");
  }

  const api = `${order.origin}/api/v1/purchase-orders/${order.pathname.split("/").at(-1)}/receive`;
  const requests = [];
  await page.route(api, (route) => {
    requests.push(route.request().postDataJSON());
    if (requests.length === 1) {
      return route.fulfill({ status: 400, json: { message: "Revisa la cantidad de la partida." } });
    }
    if (requests.length === 2 || requests.length === 5) return route.abort("failed");
    if (requests.length === 3) {
      return route.fulfill({ status: 422, json: { message: "Solicitud no validada." } });
    }
    if (requests.length === 4) {
      return route.fulfill({ status: 409, json: { message: "Cantidad recibida excede la cantidad pendiente" } });
    }
    return route.fulfill({ status: 200, json: { replayed: true } });
  });
  try {
    const quantity = page.getByRole("spinbutton", { name: "Cantidad recibida", exact: true }).first();
    const submit = page.getByRole("button", { name: "Registrar recepción", exact: true });
    const retry = page.getByRole("button", { name: "Reintentar recepción", exact: true });
    const unconfirmed = page.getByRole("alert").filter({ hasText: "No se pudo confirmar la recepción" });
    await quantity.fill("2");
    await submit.press("Enter");
    await page.getByRole("alert").filter({ hasText: "Revisa la cantidad de la partida." }).waitFor();
    if (await quantity.isDisabled() || await quantity.inputValue() !== "2") {
      throw new Error("La validación bloqueó o descartó los datos de la partida");
    }

    await submit.press("Enter");
    await unconfirmed.waitFor();
    await page.reload();
    await retry.press("Enter");
    await page.getByRole("alert").filter({ hasText: "Solicitud no validada." }).waitFor();
    await retry.press("Enter");
    await page.getByRole("alert").filter({ hasText: "Cantidad recibida excede la cantidad pendiente" }).waitFor({ timeout: 5000 });
    if (await quantity.isDisabled() || await quantity.inputValue() !== "2") {
      throw new Error("El conflicto no restauró los datos editables de la recepción");
    }

    await quantity.fill("1");
    await submit.press("Enter");
    await unconfirmed.waitFor();
    await retry.press("Enter");
    await page.getByRole("status").filter({ hasText: "Recepción confirmada." }).waitFor();
    if (requests.length !== 6 || new Set([requests[0], requests[1], requests[4]].map(({ idempotencyKey }) => idempotencyKey)).size !== 3 ||
      [requests[2], requests[3]].some((request) => JSON.stringify(requests[1]) !== JSON.stringify(request)) ||
      requests[4].items[0].quantity !== 1 || JSON.stringify(requests[4]) !== JSON.stringify(requests[5])) {
      throw new Error("Las claves y cantidades no se conservaron durante la recuperación");
    }
  } finally {
    await page.unroute(api);
  }
  return "Corrección del rechazo y del conflicto, reintento tras recarga y confirmación verificados";
}
