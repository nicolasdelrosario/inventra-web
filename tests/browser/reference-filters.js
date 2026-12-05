/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar los filtros de referencia.");
  }
  const session = await page.request.get(origin + "/api/v1/auth/me");
  if (!session.ok() || !(await session.json()).isDemo) {
    throw new Error("La prueba requiere una sesión de demo.");
  }

  const warehouses = origin + "/dashboard/almacenes/mis-almacenes";
  const noResults = page.getByRole("main").getByText("Sin resultados.", { exact: true });
  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto(warehouses + "?name=Central&responsibleUserId=responsable-anterior");
  await noResults.waitFor();
  const filters = page.getByRole("button", { name: "Filtros 2", exact: true });
  await filters.press("Enter");
  const unavailable = page.getByRole("button", { name: /Responsable.*No disponible/ });
  await unavailable.waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Exportar", exact: true }).press("Enter");
  const pendingDownload = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: /Todos los resultados/ }).press("Enter");
  const download = await pendingDownload;
  let csv = "";
  for await (const chunk of await download.createReadStream()) csv += chunk.toString();
  if (csv.trim().split("\n").length !== 1 || !csv.includes("responsibleUserId")) {
    throw new Error("La exportación filtrada debe contener solo los encabezados.");
  }

  await filters.press("Enter");
  await page.getByRole("button", { name: "Limpiar filtro de Responsable", exact: true }).press("Enter");
  await page.keyboard.press("Escape");
  await page.getByRole("cell", { name: "Almacén Central", exact: true }).waitFor();
  const remaining = new URL(page.url()).searchParams;
  if (remaining.has("responsibleUserId") || remaining.get("name") !== "Central") {
    throw new Error("Quitar el responsable debe conservar los otros filtros.");
  }

  for (const [operator, value] of [["notInArray", ["responsable-anterior"]], ["isEmpty", ""]]) {
    const query = new URLSearchParams({
      filterFlag: "advancedFilters",
      filters: JSON.stringify([{
        id: "responsibleUserId", variant: "multiSelect", operator, value, filterId: "responsable",
      }]),
    });
    await page.goto(warehouses + "?" + query);
    await noResults.waitFor();
  }

  return "Filtro inválido recuperable, CSV vacío y filtro avanzado comprobados.";
}
