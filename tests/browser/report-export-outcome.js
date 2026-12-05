/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local con más de 1.000 posiciones de stock para probar la exportación");
  }
  const assert = (condition, message) => {
    if (!condition) throw new Error(message);
  };

  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto(origin + "/dashboard/reportes?report=stock&page=2");
  await page.getByRole("heading", { name: "Stock actual", exact: true }).waitFor();
  await page.getByText("Filas 26–50", { exact: true }).waitFor();
  const reportUrl = page.url();
  const link = page.getByRole("link", { name: "Exportar CSV", exact: true });
  await page.getByRole("combobox", { name: "Tipo de reporte", exact: true }).selectOption("movements");
  const exportUrl = new URL(await link.getAttribute("href"), origin);
  assert(exportUrl.searchParams.get("report") === "stock" && !exportUrl.searchParams.has("page"),
    "La descarga debe usar el reporte aplicado desde su primera coincidencia");

  let requests = 0;
  let finish;
  const hold = new Promise(resolve => { finish = resolve; });
  const failOnce = async route => {
    requests += 1;
    await hold;
    await route.fulfill({ status: 503 });
  };
  await page.route(exportUrl.href, failOnce);
  try {
    await link.press("Enter");
    await page.getByRole("status").filter({ hasText: "Preparando el CSV…" }).waitFor();
    assert(await link.getAttribute("aria-disabled") === "true", "La exportación sigue activa mientras se prepara");
    await link.press("Enter");
    finish();
    await page.getByRole("status").filter({ hasText: "No se pudo exportar el CSV. Vuelve a intentarlo." }).waitFor();
    assert(requests === 1 && page.url() === reportUrl, "El fallo repitió la solicitud o cambió de página");
  } finally {
    finish();
    await page.unroute(exportUrl.href, failOnce);
  }

  const download = page.waitForEvent("download");
  const response = page.waitForResponse(response => response.url() === exportUrl.href);
  await link.press("Enter");
  const file = await download;
  assert(file.suggestedFilename() === "stock-truncado-a-1000.csv" && await file.failure() === null,
    "Falló la descarga con el nombre del servidor");
  const csv = await response;
  assert(csv.ok() && csv.headers()["x-export-truncated"] === "true", "La consulta de prueba no superó el límite");
  await page.getByRole("status").filter({ hasText: /El CSV incluye las primeras .+ filas\. Hay más resultados\./ }).waitFor();
  assert(await link.evaluate(control => control === document.activeElement), "Se perdió el foco del enlace al descargar");
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "El aviso ensanchó la página móvil");

  await page.getByRole("button", { name: "Ver reporte", exact: true }).press("Enter");
  await page.waitForURL(url => url.searchParams.get("report") === "movements");
  await page.getByRole("heading", { name: "Movimientos", exact: true }).waitFor();
  assert(await page.getByText(/El CSV incluye las primeras/).count() === 0, "El aviso pertenece al reporte anterior");
  const complete = page.waitForEvent("download");
  await link.press("Enter");
  assert((await complete).suggestedFilename() === "movements.csv", "El reporte completo perdió su nombre");
  await page.getByRole("status").filter({ hasText: "El CSV está listo." }).waitFor();
  return "Progreso, reintento, truncamiento y descarga completa verificados";
}
