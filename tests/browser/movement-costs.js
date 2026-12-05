/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar los costos de movimientos");
  }
  const currency = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });
  const transferLabel = "Ver movimiento DEMO-TRA-001";
  const table = page.getByRole("table", { name: "Partidas del movimiento" });
  const unitCost = table.getByRole("columnheader", { name: /Costo unitario aplicado/ });
  const totalCost = table.getByRole("columnheader", { name: /Costo total aplicado/ });

  for (const width of [390, 1366]) {
    await page.emulateMedia({ colorScheme: width === 390 ? "dark" : "light" });
    await page.setViewportSize({ width, height: 900 });
    await page.goto(origin + "/dashboard/reportes?report=movements");
    await page.getByText(/Estás en una demo temporal/).waitFor();
    await page.getByRole("link", { name: transferLabel, exact: true }).first().click();

    const row = table.getByRole("row").last();
    const position = async header => header.evaluate(element => element.cellIndex);
    const captured = await position(table.getByRole("columnheader", { name: /Costo unitario de partida/ }));
    const movementId = new URL(page.url()).pathname.split("/").at(-1);
    const response = await page.request.get(`${origin}/api/v1/movements/${movementId}`);
    if (!response.ok()) throw new Error("No se pudo leer la partida de la transferencia");
    const capturedCost = (await response.json()).items[0].unitCostCents;
    const shown = await row.getByRole("cell").nth(captured).innerText();
    if (capturedCost === null ? !shown.includes("—") : shown.trim() !== currency.format(capturedCost / 100)) {
      throw new Error("El detalle sustituyó el costo guardado por otro importe");
    }
    await row.getByRole("cell").nth(await position(unitCost)).getByText(currency.format(12.5), { exact: true }).waitFor();
    const total = row.getByRole("cell").nth(await position(totalCost)).getByText(currency.format(37.5), { exact: true });
    await total.scrollIntoViewIfNeeded();
    if (!await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)) {
      throw new Error("Las columnas monetarias ensancharon el documento");
    }

    if (width === 1366) {
      await page.getByRole("button", { name: "Exportar", exact: true }).click();
      const downloaded = page.waitForEvent("download");
      await page.getByRole("menuitem", { name: /Todos los resultados/ }).click();
      let csv = "";
      for await (const chunk of await (await downloaded).createReadStream()) csv += chunk.toString();
      const lines = csv.split("\n");
      if (lines.length !== 2 || !lines[0].endsWith('"appliedUnitCostCents","appliedTotalCostCents"') ||
          !lines[1].endsWith('"1250","3750"')) {
        throw new Error("El CSV de transferencia perdió los costos en céntimos o duplicó la partida");
      }
    }
  }

  await page.getByRole("link", { name: "Ver en Kardex", exact: true }).click();
  const ledgerRows = page.getByRole("table").getByRole("row").filter({ hasText: "DEMO-TRA-001" });
  await ledgerRows.nth(1).waitFor();
  if (await ledgerRows.count() !== 2 ||
      await ledgerRows.getByText(currency.format(37.5), { exact: true }).count() !== 2) {
    throw new Error("Los costos del detalle no concuerdan con el historial");
  }
  return "Costo de partida, valoración aplicada y CSV verificados contra el Kardex";
}
