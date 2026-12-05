/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) {
    throw new Error("Abre una demo local de Inventra");
  }
  const path = new URL("/dashboard/inventario/productos?perPage=1", base).href;
  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto(path);
  await page.getByText(/Estás en una demo temporal/).waitFor();

  const table = page.getByRole("table", { name: "Productos" });
  const row = table.getByRole("checkbox", { name: "Seleccionar fila", exact: true });
  const sku = table.getByRole("cell").filter({ hasText: /^DEMO-/ });
  const firstSku = await sku.innerText();
  const firstCell = table.getByRole("cell", { name: firstSku, exact: true });
  const previous = page.getByRole("button", { name: "Ir a la página anterior" });
  const next = page.getByRole("button", { name: "Ir a la página siguiente" });
  const bar = page.getByRole("toolbar", { name: "Acciones de selección" });
  const clear = bar.getByRole("button", { name: "Limpiar selección" });
  const remove = page.getByRole("button", { name: "Eliminar (1)", exact: true });

  async function checkActionsFit(width) {
    await bar.waitFor();
    if (await remove.count() !== 1) throw new Error("La eliminación aparece duplicada");
    for (const button of await bar.getByRole("button").all()) {
      const box = await button.boundingBox();
      if (!box || box.x < 0 || box.x + box.width > width) {
        throw new Error("Un control de selección queda fuera del ancho visible");
      }
    }
  }

  await row.check();
  await checkActionsFit(320);
  await next.click();
  await firstCell.waitFor({ state: "hidden" });
  await bar.waitFor({ state: "hidden" });
  const secondSku = await sku.innerText();
  await row.check();
  await checkActionsFit(320);

  const exporting = page.waitForEvent("download");
  await bar.getByRole("button", { name: "Exportar selección", exact: true }).press("Enter");
  let csv = "";
  for await (const chunk of await (await exporting).createReadStream()) csv += chunk.toString();
  if (!csv.includes(secondSku) || csv.includes(firstSku) || !(await row.isChecked())) {
    throw new Error("El CSV debe contener la selección visible y conservar su marca");
  }

  await clear.press("Enter");
  await bar.waitFor({ state: "hidden" });
  await previous.click();
  await firstCell.waitFor();
  if (await row.isChecked()) throw new Error("Limpiar dejó una fila seleccionada en otra página");

  await page.setViewportSize({ width: 1366, height: 900 });
  await row.check();
  await next.click();
  await firstCell.waitFor({ state: "hidden" });
  await row.check();
  await checkActionsFit(1366);
  const productResponse = await page.request.get(new URL("/api/v1/products", base).href);
  const products = await productResponse.json();
  const visibleProduct = products.find(product => product.sku === secondSku);
  if (!visibleProduct) throw new Error("Falta el producto de la segunda página");
  const responseMessage = "El producto tiene movimientos asociados.";
  const requestPaths = [];
  const interceptDelete = async route => {
    const request = route.request();
    if (request.method() !== "DELETE") return route.continue();
    requestPaths.push(new URL(request.url()).pathname);
    const ids = request.postDataJSON()?.ids;
    if (ids?.length !== 1 || ids[0] !== visibleProduct.id) {
      return route.fulfill({ status: 400, json: { message: "Se esperaba solo el producto visible" } });
    }
    return route.fulfill({ status: 409, json: { message: responseMessage } });
  };
  await page.route("**/api/v1/**", interceptDelete);
  try {
    await remove.press("Enter");
    const dialog = page.getByRole("alertdialog", { name: "Eliminar producto" });
    await dialog.getByRole("button", { name: "Eliminar", exact: true }).click();
    await dialog.getByRole("alert").filter({ hasText: responseMessage }).waitFor();
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    if (requestPaths.join() !== "/api/v1/products/bulk" || !(await row.isChecked())) {
      throw new Error("El rechazo debe conservar la selección de la tabla");
    }
  } finally {
    await page.unroute("**/api/v1/**", interceptDelete);
  }

  await page.keyboard.press("Escape");
  await bar.waitFor({ state: "hidden" });
  await previous.click();
  await firstCell.waitFor();
  if (await row.isChecked()) throw new Error("Escape dejó una fila seleccionada en otra página");

  return "Acciones visibles en móvil y escritorio, CSV de selección, rechazo y limpieza entre páginas verificados";
}
