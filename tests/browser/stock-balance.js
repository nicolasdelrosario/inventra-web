/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) {
    throw new Error("Abre una instancia local con una fila de stock editable");
  }

  const pageUrl = new URL("/dashboard/almacenes/stock", base).href;
  const balanceRoute = (url) => url.origin === base.origin && url.pathname === "/api/v1/stocks/balance";
  const adjustRoute = new URL("/api/v1/stocks/adjust", base).href;
  let quantity = 10;
  let submitted;
  await page.route(balanceRoute, (route) => route.fulfill({
    json: { quantity, reservedQuantity: 3, hasLots: false, transferableQuantity: quantity - 3 },
  }));
  await page.route(adjustRoute, (route) => {
    submitted = route.request().postDataJSON();
    quantity = 11;
    return route.fulfill({ status: 400, json: { message: "El saldo cambió. Carga las cantidades actuales antes de ajustar." } });
  });

  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(pageUrl);
    const actions = page.getByRole("button", { name: /^Acciones de stock de / }).first();
    await actions.click();
    await page.getByRole("menuitem", { name: "Ajustar", exact: true }).click();
    const adjustment = page.getByRole("dialog", { name: "Ajustar stock", exact: true });
    const field = adjustment.getByRole("spinbutton", { name: "Cantidad final", exact: true });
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
    if (submitted?.expectedBalance?.quantity !== 10 || submitted?.expectedBalance?.reservedQuantity !== 3 || await field.inputValue() !== "12") {
      throw new Error("El ajuste perdió su referencia o los datos ingresados");
    }
    await adjustment.getByRole("button", { name: "Cargar saldo actual", exact: true }).click();
    if (await field.inputValue() !== "11") throw new Error("La hoja no cargó el saldo actualizado");
    await adjustment.getByRole("button", { name: "Cancelar", exact: true }).click();

    await actions.click();
    await page.getByRole("menuitem", { name: "Transferir", exact: true }).click();
    const transfer = page.getByRole("dialog", { name: "Transferir stock", exact: true });
    await transfer.getByText("Disponibles para transferir 8 de 11 unidades. Reservadas 3.").waitFor();
    if (await transfer.getByRole("spinbutton", { name: "Cantidad a transferir" }).getAttribute("max") !== "8") {
      throw new Error("La cantidad máxima de transferencia no coincide con el saldo disponible");
    }
  } finally {
    await page.unroute(balanceRoute);
    await page.unroute(adjustRoute);
  }
  return "Referencia del ajuste, recuperación del saldo y límite transferible verificados";
}
