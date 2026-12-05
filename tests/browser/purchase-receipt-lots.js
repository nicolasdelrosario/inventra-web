/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const order = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(order.hostname) || !/\/ordenes\/[0-9a-f-]{36}$/.test(order.pathname)) {
    throw new Error("Abre una orden local con una partida de al menos tres unidades pendientes y dos lotes elegibles");
  }

  const orderId = order.pathname.split("/").at(-1);
  const endpoint = `${order.origin}/api/v1/purchase-orders/${orderId}/receive`;
  const movementId = "584ac6d9-b824-4aee-bd40-40fa05459fa3";
  const add = page.getByRole("button", { name: "Añadir otro lote", exact: true });
  const line = page.getByRole("group").filter({ has: add }).first();
  const quantities = line.getByRole("spinbutton", { name: /^Cantidad recibida/ });
  const lots = line.getByRole("combobox", { name: /^Lote/ });
  const submit = page.getByRole("button", { name: "Registrar recepción", exact: true });
  const requests = [];
  await page.route(endpoint, (route) => {
    requests.push(route.request().postDataJSON());
    if (requests.length === 1) return route.abort("failed");
    if (requests.length === 2) {
      return route.fulfill({
        status: 409,
        headers: { "x-inventra-purchase-receipt-request": orderId + ":" + requests.at(-1).idempotencyKey },
        json: { message: "Cantidad recibida excede la cantidad pendiente" },
      });
    }
    return route.fulfill({
      status: 200,
      json: {
        replayed: false,
        movementId,
        receipt: {
          id: "ea808b67-3dcc-4648-8091-dd95fc529b71",
          purchaseOrderId: orderId,
          idempotencyKey: requests.at(-1).idempotencyKey,
          movementId,
        },
      },
    });
  });

  try {
    await add.first().press("Enter");
    if (!(await quantities.nth(1).evaluate((input) => input === document.activeElement))) {
      throw new Error("El foco no pasó a la fila añadida");
    }
    await line.getByRole("button", { name: "Quitar lote 2", exact: true }).press("Enter");
    if (await quantities.count() !== 1 || !(await quantities.first().evaluate((input) => input === document.activeElement))) {
      throw new Error("Al quitar una fila, el foco no regresó a la cantidad disponible");
    }
    await add.first().press("Enter");

    await lots.first().click();
    const options = page.getByRole("option");
    const firstOptionLabel = await options.first().innerText();
    await options.first().click();
    const firstLot = await lots.first().locator('[data-slot="select-value"]').innerText();
    await lots.nth(1).click();
    if (await page.getByRole("option", { name: firstOptionLabel, exact: true }).count()) {
      throw new Error("Un lote ya asignado sigue disponible en otra fila");
    }
    await options.first().click();
    const secondLot = await lots.nth(1).locator('[data-slot="select-value"]').innerText();
    if (!firstLot || !secondLot || firstLot === secondLot) {
      throw new Error("Los selectores no muestran dos lotes distintos");
    }

    const remaining = Number(await quantities.first().getAttribute("max"));
    if (remaining < 3) throw new Error("La partida de prueba requiere tres unidades pendientes");
    await quantities.first().fill(String(remaining - 1));
    await quantities.nth(1).fill("2");
    await line.getByRole("alert").filter({ hasText: "Reduce el total" }).waitFor();
    await line.getByText(`${remaining + 1} unidades indicadas`, { exact: true }).waitFor();
    if (!(await submit.isDisabled()) || requests.length) throw new Error("El reparto superior al saldo se puede enviar");

    await quantities.nth(1).fill("1");
    await submit.press("Enter");
    await page.getByRole("alert").filter({ hasText: "No se pudo confirmar la recepción" }).waitFor();
    await page.reload();
    await page.getByRole("button", { name: "Reintentar recepción", exact: true }).press("Enter");
    await page.getByRole("alert").filter({ hasText: "Cantidad recibida excede la cantidad pendiente" }).waitFor();

    if (await quantities.first().inputValue() !== String(remaining - 1) || await quantities.nth(1).inputValue() !== "1" ||
      !(await lots.first().textContent()).includes(firstLot) || !(await lots.nth(1).textContent()).includes(secondLot)) {
      throw new Error("El formulario no restauró el reparto original");
    }
    await quantities.first().fill(String(remaining - 2));
    await submit.press("Enter");
    await page.getByRole("status").filter({ hasText: "Recepción confirmada." }).waitFor();

    const [original, retry, corrected] = requests;
    if (requests.length !== 3 || original.items.length !== 2 || original.items[0].lotId === original.items[1].lotId ||
      original.items[0].purchaseOrderItemId !== original.items[1].purchaseOrderItemId ||
      JSON.stringify(original) !== JSON.stringify(retry) || corrected.idempotencyKey === original.idempotencyKey ||
      corrected.items[0].quantity !== remaining - 2 || corrected.items[1].lotId !== original.items[1].lotId) {
      throw new Error("La recepción, el reintento o la corrección perdió la distribución por lote");
    }
  } finally {
    await page.unroute(endpoint);
  }
  return "Edición de lotes, saldo, foco y recuperación del reparto verificados";
}
