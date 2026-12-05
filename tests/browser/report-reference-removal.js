/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) throw new Error("Abre una demo local.");
  const api = origin + "/api/v1/";
  const session = await page.request.get(api + "auth/me");
  if (!session.ok() || !(await session.json()).isDemo) throw new Error("La prueba requiere una demo.");
  const marker = crypto.randomUUID();
  const name = `Referencia de reporte ${marker}`;
  const created = await page.request.post(api + "products", { data: {
    name, sku: marker, hasLots: false, hasVariants: false, minStock: 3, maxStock: 0,
    costPriceCents: 100, salePriceCents: 200, isActive: true,
  } });
  if (!created.ok()) throw new Error("No se pudo preparar un producto de demo.");
  const { id } = await created.json();
  const reports = origin + "/dashboard/reportes";
  const filter = `productId=${id}`;
  const download = page.getByRole("link", { name: "Exportar CSV", exact: true });

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(`${reports}?report=stock&${filter}`);
  await page.getByText("No hay resultados con estos filtros.", { exact: true }).waitFor();
  const empty = await page.request.get(new URL(await download.getAttribute("href"), origin).href);
  if (!empty.ok() || (await empty.text()).trim().split("\n").length !== 1) {
    throw new Error("Una consulta válida sin filas debe exportar los encabezados.");
  }

  await page.goto(`${reports}?report=low-stock&${filter}`);
  await page.getByRole("table", { name: "Stock bajo", exact: true }).getByText(name, { exact: true }).waitFor();
  const removed = await page.request.delete(api + "products/" + id);
  if (!removed.ok()) throw new Error("No se pudo retirar el producto de prueba.");
  const exportHref = new URL(await download.getAttribute("href"), origin).href;
  const response = page.waitForResponse(value => value.url() === exportHref);
  await download.press("Enter");
  if ((await response).status() !== 400) throw new Error("El filtro eliminado debe producir un rechazo de exportación.");
  await page.getByRole("status").filter({ hasText: "No se pudo exportar con estos filtros." }).waitFor({ timeout: 5000 });
  if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) {
    throw new Error("El aviso de exportación desborda el reporte en móvil.");
  }

  await page.getByRole("button", { name: "Ver reporte", exact: true }).press("Enter");
  await page.getByRole("alert").filter({ hasText: "El producto o almacén seleccionado no está disponible." }).waitFor();
  if (await download.count()) throw new Error("El reporte ofreció volver a descargar el filtro eliminado.");
  await page.getByRole("link", { name: "Limpiar filtros", exact: true }).press("Enter");
  await page.waitForURL(url => url.search === "?report=low-stock");
  await download.waitFor();
  const restored = await page.request.get(new URL(await download.getAttribute("href"), origin).href);
  if (!restored.ok()) throw new Error("La descarga debe volver a estar disponible tras limpiar los filtros.");
  return "El CSV vacío, el filtro eliminado y la recuperación desde el reporte se verificaron en la demo.";
}
