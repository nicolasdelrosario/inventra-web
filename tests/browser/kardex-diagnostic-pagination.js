/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local vacía o con al menos 21 discrepancias de saldos.");
  }
  const api = origin + "/api/v1";
  const session = await (await page.request.get(api + "/auth/me")).json();
  if (!session.isDemo) throw new Error("La prueba requiere una demo local.");

  const diagnostics = api + "/kardex/diagnostics";
  const response = await page.request.get(diagnostics);
  if (!response.ok()) throw new Error("No se pudo consultar el diagnóstico.");
  const { pageCount } = await response.json();
  const path = "/dashboard/operaciones/kardex/saldos";
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(origin + path + "?page=99999");
  if (pageCount === 0) {
    await page.getByRole("status").filter({ hasText: "No se encontraron descuadres ni asientos sin secuencia." }).waitFor();
    if (await page.getByRole("link", { name: /^Ir a la página/ }).count()) {
      throw new Error("El diagnóstico vacío ofrece una página inexistente.");
    }
    return "Diagnóstico vacío en un enlace antiguo verificado.";
  }
  if (pageCount < 2) throw new Error("La demo con discrepancias necesita al menos dos páginas.");
  const recovery = page.getByRole("link", { name: `Ir a la página ${pageCount}`, exact: true });
  if (!await recovery.count()) throw new Error("La página obsoleta no ofrece la última página.");
  await page.getByRole("status").filter({ hasText: "Esta página ya no está disponible." }).waitFor();
  await recovery.press("Enter");
  const results = page.getByRole("list", { name: "Descuadres y asientos por revisar", exact: true });
  await page.getByText(`Página ${pageCount} de ${pageCount}`, { exact: true }).waitFor();
  if (!await results.evaluate((element) => document.activeElement === element)) {
    throw new Error("El enlace de recuperación no enfocó las discrepancias.");
  }
  await page.getByRole("link", { name: "Anterior", exact: true }).press("Enter");
  await page.getByText(`Página ${pageCount - 1} de ${pageCount}`, { exact: true }).waitFor();
  if (!await results.evaluate((element) => document.activeElement === element) ||
    await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) {
    throw new Error("El diagnóstico perdió el foco o desbordó la pantalla.");
  }

  for (const query of ["page=0", "page=1e2", "page=0x10", "page=" + Number.MAX_SAFE_INTEGER, "perPage=1e1", "perPage=101"]) {
    const invalid = await page.request.get(diagnostics + "?" + query);
    if (invalid.status() !== 400) throw new Error("La API aceptó la paginación inválida " + query);
  }
  const last = await page.request.get(diagnostics + `?page=${pageCount}&perPage=20`);
  if (!last.ok() || !(await last.json()).data.length) throw new Error("La API perdió la última página válida.");
  return "Recuperación de la última página, foco móvil y parámetros de API verificados.";
}
