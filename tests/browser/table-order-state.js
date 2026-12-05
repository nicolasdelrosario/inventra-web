/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar el orden de partidas");
  }
  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto(origin + "/dashboard/reportes?report=movements");
  await page.getByText(/Estás en una demo temporal/).waitFor();
  const seedLink = page.getByRole("link", { name: "Ver movimiento DEMO-TRA-001", exact: true }).first();
  const seedId = (await seedLink.getAttribute("href")).split("/").at(-1);
  const { warehouseOriginId, items } = await (await page.request.get(`${origin}/api/v1/movements/${seedId}`)).json();
  const { productId, variantId, lotId } = items[0];
  const fixture = await page.request.post(origin + "/api/v1/movements", {
    data: {
      type: "entry",
      reason: "purchase",
      warehouseDestinationId: warehouseOriginId,
      items: [9, 1, 10].map(unitCostCents => ({ productId, variantId, lotId, quantity: 1, unitCostCents })),
    },
  });
  if (!fixture.ok()) throw new Error("La demo no pudo preparar las partidas con importes distintos");
  const { id } = await fixture.json();

  const url = new URL(`${origin}/dashboard/operaciones/movimientos/${id}`);
  url.searchParams.set("perPage", "1");
  url.searchParams.set("sort", JSON.stringify([{ id: "appliedTotalCostCents", desc: true }]));
  await page.goto(url.href);
  const table = page.getByRole("table", { name: "Partidas del movimiento" });
  const row = table.getByRole("row").nth(1);
  const header = table.getByRole("columnheader", { name: "Costo total aplicado", exact: true });
  const columnIndex = await header.evaluate(element => element.cellIndex);
  const total = row.getByRole("cell").nth(columnIndex);
  const currency = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });
  await total.getByText(currency.format(10), { exact: true }).waitFor();
  await header.getByRole("button").click();
  if (await page.getByRole("menuitemcheckbox", { name: "Desc", exact: true }).getAttribute("aria-checked") !== "true") {
    throw new Error("La cabecera no recuperó el orden descendente de la URL");
  }
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Ir a la página siguiente", exact: true }).click();
  await total.getByText(currency.format(9), { exact: true }).waitFor();
  const checkbox = row.getByRole("checkbox", { name: "Seleccionar fila", exact: true });
  const priorBackground = await row.evaluate(element => getComputedStyle(element).backgroundColor);
  await checkbox.check();
  await page.mouse.move(0, 0);
  await row.evaluate(element => Promise.all(element.getAnimations().map(animation => animation.finished)));
  const colors = await total.evaluate(cell => ({
    row: getComputedStyle(cell.parentElement).backgroundColor,
    cell: getComputedStyle(cell).backgroundColor,
  }));
  if (await row.getAttribute("data-state") !== "selected" ||
      colors.row === priorBackground || colors.cell !== "rgba(0, 0, 0, 0)") {
    throw new Error("La fila seleccionada perdió el resaltado detrás de sus celdas");
  }

  await page.getByRole("button", { name: "Exportar", exact: true }).click();
  const downloaded = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: /Todos los resultados/ }).click();
  let csv = "";
  for await (const chunk of await (await downloaded).createReadStream()) csv += chunk.toString();
  const values = csv.split("\n").slice(1).map(line => line.split(",").at(-1));
  if (values.join(",") !== '"1000","900","100"') throw new Error("El CSV perdió el orden guardado");

  await header.getByRole("button").click();
  await page.getByRole("menuitemcheckbox", { name: "Asc", exact: true }).click();
  await page.waitForURL(value => !value.searchParams.get("page") || value.searchParams.get("page") === "1");
  await total.getByText(currency.format(1), { exact: true }).waitFor();
  return "Orden guardado, reinicio de página, selección y CSV verificados";
}
