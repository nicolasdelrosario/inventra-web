/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const order = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(order.hostname) || !/\/ordenes\/[0-9a-f-]{36}$/.test(order.pathname)) {
    throw new Error("Abre una orden local de prueba con una partida pendiente sin lote");
  }

  const api = `${order.origin}/api/v1/purchase-orders/${order.pathname.split("/").at(-1)}/receive`;
  const requests = [];
  await page.route(api, (route) => {
    requests.push(route.request().postDataJSON());
    if (requests.length === 1) {
      return route.fulfill({ status: 400, json: { message: "Revisa la cantidad de la partida." } });
    }
    if (requests.length === 2) return route.abort("failed");
    return route.fulfill({ status: 200, json: { replayed: true } });
  });
  try {
    const quantity = page.getByRole("spinbutton", { name: "Cantidad recibida", exact: true }).first();
    const submit = page.getByRole("button", { name: "Registrar recepción", exact: true });
    await quantity.fill("1");
    await submit.press("Enter");
    await page.getByRole("alert").filter({ hasText: "Revisa la cantidad de la partida." }).waitFor();
    if (await quantity.isDisabled() || await quantity.inputValue() !== "1") {
      throw new Error("La validación bloqueó o descartó los datos de la partida");
    }

    await submit.press("Enter");
    await page.getByRole("alert").filter({ hasText: "No se pudo confirmar la recepción" }).waitFor();
    await page.reload();
    await page.getByRole("button", { name: "Reintentar recepción", exact: true }).press("Enter");
    await page.getByRole("status").filter({ hasText: "Recepción confirmada." }).waitFor();
    if (requests.length !== 3 || requests[0].idempotencyKey === requests[1].idempotencyKey ||
      JSON.stringify(requests[1]) !== JSON.stringify(requests[2])) {
      throw new Error("El reintento no conservó la solicitud original tras recargar");
    }
  } finally {
    await page.unroute(api);
  }
  return "Corrección del rechazo y reintento tras recarga verificados";
}
