/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar la exportación de tablas");
  }
  const path = "/dashboard/inventario/productos";
  const trigger = page.getByRole("button", { name: "Exportar", exact: true });
  const allResults = page.getByRole("menuitem", { name: /Todos los resultados/ });
  const capture = async menuItem => {
    await trigger.click();
    const event = page.waitForEvent("download");
    await page.getByRole("menuitem", { name: menuItem }).click();
    const file = await event;
    let text = "";
    for await (const chunk of await file.createReadStream()) text += chunk.toString();
    return { filename: file.suggestedFilename(), text };
  };

  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto(origin + path);
  await page.getByText(/Estás en una demo temporal/).waitFor();
  const pending = page.getByRole("button", { name: "Preparando CSV…", exact: true });
  let requests = 0;
  let reject;
  const hold = new Promise(resolve => { reject = resolve; });
  const matches = url => url.pathname === path;
  const fail = async route => {
    if (!route.request().headers()["next-action"]) return route.continue();
    requests += 1;
    await hold;
    await route.fulfill({ status: 503 });
  };
  await page.route(matches, fail);
  try {
    await trigger.press("Enter");
    await allResults.press("Enter");
    await pending.waitFor();
    if (await pending.getAttribute("aria-disabled") !== "true" ||
        !await pending.evaluate(button => button === document.activeElement)) {
      throw new Error("El estado de preparación debe conservar el foco y bloquear el menú");
    }
    await pending.press("Enter");
    if (await allResults.isVisible()) throw new Error("El menú volvió a abrirse durante la espera");
    reject();
    await page.getByText("No se pudo exportar el resultado filtrado.", { exact: true }).waitFor();
    if (requests !== 1) throw new Error("Se duplicó la solicitud pendiente");
  } finally {
    reject();
    await page.unroute(matches, fail);
  }

  const all = await capture(/Todos los resultados/);
  const current = await capture(/Página actual/);
  const firstProduct = page.getByRole("table").getByRole("row").nth(1);
  await firstProduct.getByRole("checkbox", { name: "Seleccionar fila" }).check();
  const selected = await capture(/Selección visible/);
  if (all.filename !== "products-resultados.csv" || current.filename !== "products-pagina-1.csv" ||
      selected.filename !== "products-seleccion.csv" || current.text !== all.text ||
      selected.text !== current.text.split("\n").slice(0, 2).join("\n")) {
    throw new Error("Los tres CSV dejaron de respetar las filas y los alcances de la tabla");
  }

  return "Espera, foco, reintento y los tres alcances de CSV verificados";
}
