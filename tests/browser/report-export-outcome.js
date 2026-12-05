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
  const visibleRows = page.getByRole("main").getByText("Filas 26–50", { exact: true });
  await visibleRows.waitFor();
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

  await page.goto(origin + "/dashboard/reportes?report=stock&positiveStock=true");
  await page.getByRole("heading", { name: "Stock actual", exact: true }).waitFor();
  const previousExport = new URL(await link.getAttribute("href"), origin).href;
  const releasePrevious = Promise.withResolvers();
  const holdPrevious = async (route) => {
    await releasePrevious.promise;
    await route.fulfill({
      status: 200,
      headers: { "content-type": "text/csv", "content-disposition": 'attachment; filename="anterior.csv"' },
      body: "sku\nPRUEBA\n",
    }).catch(() => undefined);
  };
  await page.route(previousExport, holdPrevious);
  const files = [];
  const recordDownload = (file) => files.push(file.suggestedFilename());
  page.on("download", recordDownload);
  try {
    const cancelled = page.waitForEvent("requestfailed", (request) => request.url() === previousExport);
    await link.press("Enter");
    await page.getByRole("status").filter({ hasText: "Preparando el CSV…" }).waitFor();
    await page.getByRole("link", { name: "Limpiar filtros", exact: true }).click();
    await page.waitForURL(url => !url.searchParams.has("positiveStock"));
    const failed = await cancelled;
    assert(failed.failure()?.errorText.includes("ABORTED"), "El cambio de consulta no canceló el CSV anterior");
    releasePrevious.resolve();
    assert(files.length === 0 && await link.getAttribute("aria-disabled") === null,
      "La consulta nueva recibió la descarga o el estado anterior");
  } finally {
    releasePrevious.resolve();
    await page.unroute(previousExport, holdPrevious);
    page.off("download", recordDownload);
  }

  const currentExport = new URL(await link.getAttribute("href"), origin).href;
  const releaseCurrent = Promise.withResolvers();
  const holdCurrent = async (route) => {
    const csv = await route.fetch();
    await releaseCurrent.promise;
    await route.fulfill({ response: csv });
  };
  await page.route(currentExport, holdCurrent);
  try {
    await link.press("Enter");
    await page.getByRole("navigation", { name: "Paginación del reporte" })
      .getByRole("link", { name: "Siguiente", exact: true }).click();
    await visibleRows.waitFor();
    assert(await link.getAttribute("aria-disabled") === "true", "Paginar interrumpió la preparación del mismo reporte");
    const continued = page.waitForEvent("download");
    releaseCurrent.resolve();
    assert((await continued).suggestedFilename() === "stock-truncado-a-1000.csv",
      "La descarga en curso cambió de alcance al paginar");
  } finally {
    releaseCurrent.resolve();
    await page.unroute(currentExport, holdCurrent);
  }

  await page.goto(origin + "/dashboard/reportes?report=stock&positiveStock=true");
  const sessionUrl = origin + "/api/v1/auth/me";
  const releaseSession = Promise.withResolvers();
  const holdSession = async (route) => {
    const session = await route.fetch();
    await releaseSession.promise;
    await route.fulfill({ response: session }).catch(() => undefined);
  };
  await page.route(sessionUrl, holdSession);
  try {
    const checking = page.waitForRequest(sessionUrl);
    const cancelledCheck = page.waitForEvent("requestfailed", (request) => request.url() === sessionUrl);
    await link.press("Enter");
    await checking;
    await page.getByRole("navigation", { name: "Ruta de navegación" })
      .getByRole("link", { name: "Dashboard", exact: true }).click();
    await page.waitForURL(origin + "/dashboard");
    assert((await cancelledCheck).failure()?.errorText.includes("ABORTED"),
      "El reporte anterior siguió comprobando la sesión después de salir de la página");
  } finally {
    releaseSession.resolve();
    await page.unroute(sessionUrl, holdSession);
  }
  await page.goBack();
  await page.getByRole("heading", { name: "Stock actual", exact: true }).waitFor();
  assert(await link.getAttribute("aria-disabled") === null, "Volver al reporte dejó inactiva la exportación");
  return "Progreso, reintento, truncamiento, cancelación al filtrar y continuidad al paginar verificados";
}
