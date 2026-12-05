/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) throw new Error("Abre una demo local.");
  const session = await page.request.get(origin + "/api/v1/auth/me");
  if (!session.ok() || !(await session.json()).isDemo) throw new Error("La prueba requiere una demo.");
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  await page.setViewportSize({ width: 320, height: 800 });
  const form = page.getByRole("form", { name: "Filtros del reporte", exact: true });
  const movementType = form.getByRole("combobox", { name: "Tipo de movimiento", exact: true });
  const downloadLink = page.getByRole("link", { name: "Exportar CSV", exact: true });
  const report = page.getByRole("table", { name: "Movimientos", exact: true });
  const amount = (value) => BigInt(value.replace(/[^0-9]/g, ""));

  for (const [type, label] of [["entry", "Entrada"], ["exit", "Salida"]]) {
    await page.goto(origin + "/dashboard");
    const activity = page.getByRole("region", { name: "Entradas y salidas", exact: true });
    const link = activity.getByRole("link", { name: new RegExp(`unidades de ${label.toLowerCase()} del`) }).first();
    const expected = amount(await link.innerText());
    const day = await link.locator("xpath=ancestor::tr").locator("time").getAttribute("datetime");
    await link.press("Enter");
    await page.waitForURL(url => url.searchParams.get("movementType") === type && url.hash === "#report-result");
    assert(await movementType.inputValue() === type &&
      await form.getByLabel("Desde (UTC)", { exact: true }).inputValue() === day &&
      await form.getByLabel("Hasta (UTC)", { exact: true }).inputValue() === day,
      "El enlace perdió el día UTC o el tipo de la cifra.");
    const columns = await report.getByRole("columnheader").allTextContents();
    const values = await report.locator("tbody tr").evaluateAll((rows) => rows.map((row) =>
      [...row.cells].map((cell) => cell.textContent?.trim())));
    const total = values.reduce((sum, row) => sum + amount(row[columns.indexOf("Cantidad")]), BigInt(0));
    assert(total === expected && values.every(row => row[columns.indexOf("Tipo de movimiento")] === label),
      "El reporte no explica la misma cifra del resumen.");
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "El reporte desborda a 320 px.");

    const download = page.waitForEvent("download");
    await downloadLink.press("Enter");
    const file = await download;
    let csv = "";
    for await (const chunk of await file.createReadStream()) csv += String(chunk);
    const rows = csv.trimEnd().split("\n").slice(1);
    assert(file.suggestedFilename() === "movements.csv" && rows.length === values.length &&
      rows.every(row => row.startsWith(`"${day}T`) && row.includes(`","${type}",`)),
      "El CSV incluyó filas de otro día o tipo.");
  }

  const reportType = form.getByRole("combobox", { name: "Tipo de reporte", exact: true });
  await reportType.selectOption("stock");
  await movementType.waitFor({ state: "hidden" });
  assert(await form.evaluate(node => !new FormData(node).has("movementType")), "Stock envía el tipo de movimiento.");
  await reportType.selectOption("movements");
  assert(await movementType.inputValue() === "exit", "Cambiar de reporte en el borrador perdió el tipo aplicado.");
  await movementType.selectOption("transfer");
  assert(new URL(await downloadLink.getAttribute("href"), origin).searchParams.get("movementType") === "exit",
    "El CSV se adelantó al borrador del filtro.");
  await form.getByRole("button", { name: "Ver reporte", exact: true }).press("Enter");
  await page.waitForURL(url => url.searchParams.get("movementType") === "transfer");
  await report.getByRole("cell", { name: "Transferencia", exact: true }).first().waitFor();
  return "Cifras del resumen, filtros UTC, teclado y CSV verificados a 320 px.";
}
