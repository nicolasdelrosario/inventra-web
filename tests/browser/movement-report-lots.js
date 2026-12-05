/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar el reporte de movimientos");
  }
  const report = origin + "/dashboard/reportes?report=movements";
  const lotNumber = "DEMO-CAF-LOTE-01";
  for (const width of [390, 1366]) {
    await page.emulateMedia({ colorScheme: width === 390 ? "dark" : "light" });
    await page.setViewportSize({ width, height: 900 });
    await page.goto(report);
    await page.getByText(/Estás en una demo temporal/).waitFor();
    const transferRows = page.getByRole("row").filter({ hasText: "DEMO-TRA-001" });
    const originLot = transferRows.getByRole("link", { name: `Lote ${lotNumber} en Almacén Central, ver Kardex`, exact: true });
    const destinationLot = transferRows.getByRole("link", { name: `Lote ${lotNumber} en Tienda Miraflores, ver Kardex`, exact: true });
    const [source, destination] = await Promise.all([originLot.getAttribute("href"), destinationLot.getAttribute("href")])
      .then(hrefs => hrefs.map(href => new URL(href, origin)));
    if (!source.searchParams.get("movementId") ||
        source.searchParams.get("movementId") !== destination.searchParams.get("movementId") ||
        !source.searchParams.get("lotId") || !destination.searchParams.get("lotId") ||
        source.searchParams.get("lotId") === destination.searchParams.get("lotId")) {
      throw new Error("Los enlaces de la transferencia no acotan el historial al lote de cada almacén");
    }
    if (!await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)) {
      throw new Error("El reporte ensanchó la página");
    }

    if (width === 1366) {
      const exportResponse = page.waitForResponse(response => response.url().includes("/reportes/export?"));
      const downloaded = page.waitForEvent("download");
      await page.getByRole("link", { name: "Exportar CSV" }).click();
      const csv = await (await exportResponse).text();
      const [headers, ...rows] = csv.split("\n");
      const transferLines = rows.filter(line => line.includes("DEMO-TRA-001"));
      if (!headers.endsWith('"lotNumber"') ||
          transferLines.length !== 2 || !transferLines.every(line => line.endsWith(`"${lotNumber}"`))) {
        throw new Error("El CSV perdió el lote de una de las filas de la transferencia");
      }
      await downloaded;
    }

    await destinationLot.click();
    await page.getByText("Vista filtrada por lote y movimiento", { exact: true }).waitFor();
    const ledgerRow = page.getByRole("row").filter({ hasText: lotNumber });
    await ledgerRow.getByText("Tienda Miraflores", { exact: true }).waitFor();
    if (await ledgerRow.count() !== 1) throw new Error("El Kardex mezcló asientos de otros lotes");

    await page.goto(report);
    await transferRows.getByRole("link", { name: "Ver movimiento DEMO-TRA-001", exact: true }).first().click();
    const detail = page.getByRole("table", { name: "Partidas del movimiento" });
    await detail.getByRole("columnheader", { name: /SKU de variante/ }).waitFor();
    await detail.getByRole("cell", { name: "DEMO-CAF-500-A", exact: true }).waitFor();
    if (width === 1366) {
      await page.getByRole("button", { name: "Exportar", exact: true }).click();
      const downloaded = page.waitForEvent("download");
      await page.getByRole("menuitem", { name: /Todos los resultados/ }).click();
      let csv = "";
      for await (const chunk of await (await downloaded).createReadStream()) {
        csv += chunk.toString();
      }
      if (!csv.split("\n")[0].includes('"variantSku"') || !csv.includes('"DEMO-CAF-500-A"')) {
        throw new Error("El CSV de partidas perdió el SKU de la variante");
      }
    }
  }

  return "Reporte, CSV, Kardex filtrado por lote y SKU en partidas verificados";
}
