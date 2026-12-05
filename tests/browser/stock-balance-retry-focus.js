/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const { hostname, origin } = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(hostname)) throw new Error("Abre una demo local.");
  const api = origin + "/api/v1";
  async function get(path) {
    const response = await page.request.get(api + path);
    if (!response.ok()) throw new Error("No se pudo abrir " + path);
    return response.json();
  }
  if (!(await get("/auth/me")).isDemo) throw new Error("La prueba requiere una demo.");
  const stock = (await get("/stocks")).find(({ productSku }) => productSku === "DEMO-BOT-750");
  if (!stock) throw new Error("Falta la posición de botella de la demo.");
  const adjust = { title: "Ajustar stock", action: "Ajustar", field: "Cantidad final", ready: "Saldo actual 10 unidades." };
  const transfer = { title: "Transferir stock", action: "Transferir", field: "Cantidad a transferir", ready: "Disponibles para transferir 9 de 10 unidades." };
  const movement = { title: "Registrar movimiento", action: "Registrar", field: "Cantidad", ready: "Quedan 9 unidades para este ítem." };
  await page.setViewportSize({ width: 320, height: 840 });

  for (const scenario of [adjust, transfer, movement]) {
    const release = Promise.withResolvers();
    const requests = [];
    let stage = "initial";
    const balanceUrl = (url) => url.origin === origin && url.pathname === "/api/v1/stocks/balance";
    const respond = async (route) => {
      if (stage === "error") return route.fulfill({ status: 503, json: { message: "Saldo temporalmente indisponible" } });
      if (stage === "retry") await release.promise;
      return route.fulfill({ json: { quantity: 10, reservedQuantity: 1, transferableQuantity: 9, hasLots: false } });
    };
    const intercept = (route) => {
      const response = respond(route);
      requests.push(response);
      return response;
    };
    await page.route(balanceUrl, intercept);
    try {
      const sheet = page.getByRole("dialog", { name: scenario.title, exact: true });
      if (scenario === movement) {
        await page.goto(origin + "/dashboard/operaciones/movimientos");
        await page.getByRole("button", { name: "Nuevo movimiento", exact: true }).press("Enter");
        await sheet.getByRole("combobox", { name: "Tipo", exact: true }).click();
        await page.getByRole("option", { name: "Salida", exact: true }).click();
        await sheet.getByRole("combobox", { name: "Almacén origen", exact: true }).click();
        await page.getByRole("option", { name: stock.warehouseName, exact: true }).click();
        await sheet.getByRole("button", { name: "Producto", exact: true }).click();
        await page.getByRole("combobox", { name: "Buscar producto", exact: true }).fill(stock.productSku);
        await page.getByRole("option", { name: /Botella reutilizable/ }).click();
        await sheet.getByRole("button", { name: "Variante", exact: true }).click();
        await page.getByRole("option").filter({ hasText: stock.variantSku }).click();
      } else {
        await page.goto(origin + "/dashboard/almacenes/stock");
        await page.getByRole("button", { name: /^Acciones de stock de Botella reutilizable/ }).click();
        await page.getByRole("menuitem", { name: scenario.action, exact: true }).click();
      }
      const ready = sheet.getByRole("status").filter({ hasText: scenario.ready });
      await ready.waitFor();
      const field = sheet.getByRole("spinbutton", { name: scenario.field, exact: true });
      const draft = scenario === adjust ? "12" : "2";
      await field.fill(draft);
      stage = "error";
      await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")));
      const retry = sheet.getByRole("button", { name: "Reintentar consulta", exact: true });
      await retry.waitFor({ timeout: 18000 });
      stage = "retry";
      await retry.press("Enter");
      const loading = sheet.getByRole("status").filter({ hasText: "Consultando el saldo" });
      await loading.and(page.locator(":focus")).waitFor({ timeout: 5000 });
      if (await field.inputValue() !== draft) throw new Error("La consulta perdió el valor ingresado en " + scenario.title);
      release.resolve();
      await ready.and(page.locator(":focus")).waitFor();
      if (await field.inputValue() !== draft || await retry.count()) throw new Error("El reintento no recuperó " + scenario.title);
      await sheet.getByRole("button", { name: "Cancelar", exact: true }).press("Enter");
      await sheet.waitFor({ state: "hidden" });
    } finally {
      release.resolve();
      await Promise.allSettled(requests);
      await page.unroute(balanceUrl, intercept);
    }
  }
  return "Error, reintento, foco y borrador verificados en las tres hojas a 320 px.";
}
