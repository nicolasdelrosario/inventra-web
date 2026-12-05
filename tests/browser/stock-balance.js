/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) {
    throw new Error("Abre una demo local con stock editable y dos almacenes activos");
  }

  const pageUrl = new URL("/dashboard/almacenes/stock", base).href;
  const balanceRoute = (url) => url.origin === base.origin && url.pathname === "/api/v1/stocks/balance";
  const adjustRoute = new URL("/api/v1/stocks/adjust", base).href;
  const transferRoute = new URL("/api/v1/stocks/transfer", base).href;
  const movementId = "5d8ae998-39d5-4f64-94ab-95638355a3a6";
  let quantity = 10;
  let reservedQuantity = 3;
  let holdBalance;
  let releaseBalance;
  const submitted = [];
  await page.route(balanceRoute, async (route) => {
    await holdBalance;
    return route.fulfill({
      json: { quantity, reservedQuantity, hasLots: false, transferableQuantity: quantity - reservedQuantity },
    });
  });
  await page.route(adjustRoute, (route) => {
    submitted.push(route.request().postDataJSON());
    quantity = submitted.length === 1 ? 11 : 13;
    reservedQuantity = 4;
    return route.fulfill({
      status: 409,
      headers: { "x-inventra-adjustment-key": submitted.at(-1).idempotencyKey },
      json: { code: "STOCK_BALANCE_CHANGED", message: "El saldo cambió." },
    });
  });
  const transferAttempts = [];
  await page.route(transferRoute, (route) => {
    const request = route.request().postDataJSON();
    transferAttempts.push(request);
    const headers = { "x-inventra-transfer-key": request.idempotencyKey, location: "/api/v1/movements/" + movementId };
    if (transferAttempts.length === 1) return route.abort("failed");
    if (transferAttempts.length === 2) return route.fulfill({ status: 422, json: { message: "Solicitud sin validar." } });
    if (transferAttempts.length === 3) return route.fulfill({ status: 200, headers });
    if (transferAttempts.length === 4) {
      return route.fulfill({ status: 204, headers: { ...headers, location: "/api/v1/products/" + movementId } });
    }
    if (transferAttempts.length === 5) {
      return route.fulfill({ status: 204, headers: { ...headers, "x-inventra-transfer-key": movementId } });
    }
    if (transferAttempts.length === 7) {
      quantity = reservedQuantity + 1;
      holdBalance = new Promise(resolve => { releaseBalance = resolve; });
      return route.fulfill({ status: 400, headers: { "x-inventra-transfer-key": request.idempotencyKey },
        json: { message: "Stock insuficiente para el traslado." } });
    }
    return route.fulfill({ status: 204, headers });
  });

  const hydrationErrors = [];
  const recordHydrationError = (error) => {
    if (/Minified React error #418|hydration failed/i.test(error.message)) hydrationErrors.push(error.message);
  };
  page.on("pageerror", recordHydrationError);
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(pageUrl);
    const actions = page.getByRole("button", { name: /^Acciones de stock de Botella reutilizable/ });
    const actionId = await actions.getAttribute("id");
    await actions.click();
    await page.getByRole("menuitem", { name: "Ajustar", exact: true }).click();
    const adjustment = page.getByRole("dialog", { name: "Ajustar stock", exact: true });
    const field = adjustment.getByRole("spinbutton", { name: "Cantidad final", exact: true });
    const reserved = adjustment.getByRole("spinbutton", { name: "Cantidad reservada final", exact: true });
    const submit = adjustment.getByRole("button", { name: "Ajustar", exact: true });
    await adjustment.getByText("Saldo actual 10 unidades. Reservadas 3.").waitFor();
    if (!(await submit.isDisabled())) throw new Error("Se puede guardar un ajuste sin cambios");
    await field.fill("");
    await adjustment.getByRole("alert").filter({ hasText: "Ingresa la cantidad final." }).waitFor();
    if (await field.inputValue() !== "" || !(await submit.isDisabled())) {
      throw new Error("La cantidad borrada se interpreta como un ajuste");
    }
    await field.fill("12");
    await adjustment.getByText("Saldo final sin reservar 9 unidades.").waitFor();
    await submit.press("Enter");
    await adjustment.getByRole("alert").filter({ hasText: "El saldo cambió" }).waitFor();
    if (submitted[0]?.expectedBalance?.quantity !== 10 || submitted[0]?.expectedBalance?.reservedQuantity !== 3 || await field.inputValue() !== "12") {
      throw new Error("El ajuste perdió su referencia o los datos ingresados");
    }
    await adjustment.getByText("Saldo actual 11 unidades. Reservadas 4.").waitFor();
    if (!(await submit.isDisabled())) throw new Error("El ajuste se puede guardar antes de revisar el saldo");
    await adjustment.getByRole("button", { name: "Conservar mis cambios", exact: true }).press("Enter");
    await adjustment.getByText("Saldo final sin reservar 8 unidades.").waitFor();
    await page.waitForFunction(id => document.activeElement?.id === id, await field.getAttribute("id"));
    if (submitted.length !== 1 || await field.inputValue() !== "12" || await reserved.inputValue() !== "4") {
      throw new Error("La revisión perdió la edición o sobrescribió la reserva actual");
    }
    await submit.press("Enter");
    await adjustment.getByText("Saldo actual 13 unidades. Reservadas 4.").waitFor();
    if (submitted[1]?.expectedBalance?.quantity !== 11 || submitted[1]?.expectedBalance?.reservedQuantity !== 4 || submitted[1]?.reservedQuantity !== 4) {
      throw new Error("El reintento no usa la nueva referencia");
    }
    await adjustment.getByRole("button", { name: "Cargar saldo actual", exact: true }).click();
    if (await field.inputValue() !== "13" || await reserved.inputValue() !== "4" || !(await submit.isDisabled())) {
      throw new Error("La hoja no cargó el saldo actualizado completo");
    }
    await adjustment.getByRole("button", { name: "Cancelar", exact: true }).click();
    await page.waitForFunction(id => document.activeElement?.id === id, actionId);

    await actions.click();
    await page.getByRole("menuitem", { name: "Transferir", exact: true }).click();
    const transfer = page.getByRole("dialog", { name: "Transferir stock", exact: true });
    await transfer.getByText("Disponibles para transferir 9 de 13 unidades. Reservadas 4.").waitFor();
    if (await transfer.getByRole("spinbutton", { name: "Cantidad a transferir" }).getAttribute("max") !== "9") {
      throw new Error("La cantidad máxima de transferencia no coincide con el saldo disponible");
    }
    await transfer.getByRole("combobox", { name: "Almacén destino", exact: true }).click();
    await page.getByRole("option").and(page.locator(':not([data-disabled]):not([aria-disabled="true"])')).first().click();
    const amount = transfer.getByRole("spinbutton", { name: "Cantidad a transferir" });
    await amount.fill("2");
    await transfer.getByRole("button", { name: "Transferir", exact: true }).click();
    const pending = page.getByRole("dialog", { name: "Confirmar transferencia", exact: true });
    await pending.getByRole("alert").filter({ hasText: "No se pudo confirmar la transferencia" }).waitFor();
    await pending.getByText("2 unidades solicitadas.", { exact: true }).waitFor();
    const history = pending.getByRole("link", { name: "Consultar transferencias en otra pestaña", exact: true });
    const historyUrl = new URL(await history.getAttribute("href"), base);
    if (historyUrl.searchParams.get("type") !== "transfer" ||
      !historyUrl.searchParams.get("warehouseOriginId") || !historyUrl.searchParams.get("warehouseDestinationId")) {
      throw new Error("La transferencia incierta perdió la edición o el contexto del historial");
    }
    quantity = reservedQuantity;
    await page.reload();
    await page.getByRole("button", { name: "Transferir stock", exact: true }).click();
    await pending.getByText("2 unidades solicitadas.", { exact: true }).waitFor();
    const retry = pending.getByRole("button", { name: "Reintentar la misma transferencia", exact: true });
    for (const message of [
      "Solicitud sin validar.",
      "No se pudo confirmar la transferencia",
      "No se pudo confirmar la transferencia",
      "No se pudo confirmar la transferencia",
    ]) {
      const replied = page.waitForResponse(response => response.url() === transferRoute);
      await retry.click();
      await replied;
      await pending.getByRole("alert").filter({ hasText: message }).waitFor();
    }
    await retry.click();
    const result = page.getByRole("dialog", { name: "Transferencia registrada", exact: true });
    await result.getByText("2 unidades transferidas.", { exact: true }).waitFor();
    if (transferAttempts.length !== 6 || !transferAttempts[0]?.idempotencyKey ||
      transferAttempts.some(attempt => JSON.stringify(attempt) !== JSON.stringify(transferAttempts[0]))) {
      throw new Error("El reintento cambió la clave o los datos de la transferencia");
    }
    if (await result.getByRole("link", { name: "Ver movimiento", exact: true }).getAttribute("href") !== "/dashboard/operaciones/movimientos/" + movementId) {
      throw new Error("La confirmación enlaza otro movimiento");
    }
    await result.getByRole("button", { name: "Cerrar", exact: true }).click();
    await page.waitForFunction(() => document.activeElement?.id === "transfer-stock-trigger");

    quantity = 13;
    await actions.click();
    await page.getByRole("menuitem", { name: "Transferir", exact: true }).click();
    await transfer.getByText("Disponibles para transferir 9 de 13 unidades. Reservadas 4.").waitFor();
    await transfer.getByRole("combobox", { name: "Almacén destino", exact: true }).click();
    await page.getByRole("option").and(page.locator(':not([data-disabled]):not([aria-disabled="true"])')).first().click();
    await amount.fill("2");
    const send = transfer.getByRole("button", { name: "Transferir", exact: true });
    await send.click();
    await transfer.getByText("Consultando el saldo del almacén origen…", { exact: true }).waitFor();
    if (!await send.isDisabled() || await amount.inputValue() !== "2") {
      throw new Error("El rechazo perdió la cantidad o permitió enviar con el saldo anterior");
    }
    releaseBalance();
    await transfer.getByRole("alert").filter({ hasText: "Reduce la cantidad a 1 unidad como máximo." }).waitFor();
    if (!await send.isDisabled() || await amount.getAttribute("aria-invalid") !== "true") {
      throw new Error("El nuevo saldo no limitó la cantidad");
    }
    await amount.fill("1");
    await send.click();
    await result.getByText("1 unidad transferida.", { exact: true }).waitFor();
    if (transferAttempts[6]?.idempotencyKey === transferAttempts[7]?.idempotencyKey ||
      transferAttempts[7]?.quantity !== 1) throw new Error("La corrección no usó los datos y la clave nuevos");
    await result.getByRole("button", { name: "Cerrar", exact: true }).click();
    await page.waitForFunction(id => document.activeElement?.id === id, actionId);
  } finally {
    page.off("pageerror", recordHydrationError);
    releaseBalance?.();
    await page.unroute(balanceRoute);
    await page.unroute(adjustRoute);
    await page.unroute(transferRoute);
  }
  if (hydrationErrors.length) throw new Error(hydrationErrors.join("\n"));
  return "Ajuste, foco, confirmación de traslados y corrección del saldo verificados";
}
