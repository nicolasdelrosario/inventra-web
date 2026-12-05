/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const address = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(address.hostname) || !address.pathname.endsWith("/movimientos")) {
    throw new Error("Abre el listado local de movimientos con permiso para registrar uno");
  }

  const viewport = page.viewportSize();
  const sheet = page.getByRole("dialog", { name: "Registrar movimiento" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Nuevo movimiento" }).click();
  try {
    const type = sheet.getByRole("combobox", { name: "Tipo", exact: true });
    const reason = sheet.getByRole("combobox", { name: "Motivo", exact: true });
    for (const [label, expectedReason, hasOrigin, hasDestination] of [
      ["Transferencia", "Manual", true, true],
      ["Salida", "Venta", true, false],
      ["Entrada", "Compra", false, true],
    ]) {
      await type.click();
      await page.getByRole("option", { name: label, exact: true }).click();
      if ((await reason.innerText()).trim() !== expectedReason ||
        Boolean(await sheet.getByRole("combobox", { name: "Almacén origen" }).count()) !== hasOrigin ||
        Boolean(await sheet.getByRole("combobox", { name: "Almacén destino" }).count()) !== hasDestination) {
        throw new Error(label + " perdió su motivo o mostró almacenes incorrectos");
      }
      if (await sheet.getByRole("button", { name: "Producto", exact: true }).isDisabled() !== hasOrigin) {
        throw new Error(label + " habilitó la búsqueda con un origen incorrecto");
      }
    }
    if (!(await sheet.evaluate((node) => node.clientWidth >= innerWidth - 2 && node.scrollWidth <= node.clientWidth + 1))) {
      throw new Error("La hoja de movimientos no cabe en la pantalla móvil");
    }
  } finally {
    await sheet.getByRole("button", { name: "Cancelar", exact: true }).click();
    if (viewport) await page.setViewportSize(viewport);
  }
  return "Motivos, almacenes y ancho móvil de la hoja de movimientos verificados";
}
