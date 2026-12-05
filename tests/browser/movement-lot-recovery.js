/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const { hostname, origin } = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(hostname)) throw new Error("Abre una demo local.");
  const base = origin + "/api/v1";
  const auth = await page.request.get(base + "/auth/me");
  if (!auth.ok() || !(await auth.json()).isDemo) throw new Error("La prueba requiere una demo.");
  const warehouseId = crypto.randomUUID();
  const productId = crypto.randomUUID();
  const variantId = crypto.randomUUID();
  const chosen = { id: crypto.randomUUID(), lotNumber: "LOTE-ANTERIOR", currentQuantity: 9, expirationDate: null, isExpired: false };
  const replacement = { ...chosen, id: crypto.randomUUID(), lotNumber: "LOTE-ACTIVO" };
  const release = Promise.withResolvers();
  const requests = [];
  const attempts = [];
  let stage = "initial";
  const fixtures = {
    "/api/v1/warehouses": [{ id: warehouseId, name: "Almacén de prueba", isActive: true }],
    "/api/v1/products/options": [{ id: productId, name: "Producto de prueba", sku: "PROD-123", hasLots: true }],
    ["/api/v1/product-variants/" + productId]: [{ id: variantId, name: "Variante de prueba", sku: "VAR-123", selectable: true }],
    "/api/v1/stocks/balance": { quantity: 9, transferableQuantity: 9, reservedQuantity: 0, hasLots: true },
  };
  const mock = (url) => url.origin === origin && Object.hasOwn(fixtures, url.pathname);
  const endpoint = base + "/movements";
  const lots = (url) => url.origin === origin && url.pathname === "/api/v1/movements/lot-options";
  const respond = async (route) => {
    if (stage === "error") return route.fulfill({ status: 503, json: { message: "Consulta temporalmente indisponible" } });
    if (stage === "retry") await release.promise;
    return route.fulfill({ json: stage === "initial" ? [chosen, replacement] : [replacement] });
  };
  await page.route(mock, (route) => route.fulfill({ json: fixtures[new URL(route.request().url()).pathname] }));
  await page.route(lots, (route) => {
    const response = respond(route);
    requests.push(response);
    return response;
  });
  await page.route(endpoint, (route) => {
    if (route.request().method() !== "POST") return route.continue();
    const sent = route.request().postDataJSON();
    attempts.push(sent);
    return route.fulfill({ status: 201, headers: { "x-inventra-movement-key": sent.idempotencyKey }, json: { id: productId } });
  });
  try {
    await page.setViewportSize({ width: 320, height: 840 });
    await page.goto(origin + "/dashboard/operaciones/movimientos");
    await page.getByRole("button", { name: "Nuevo movimiento", exact: true }).click();
    const sheet = page.getByRole("dialog", { name: "Registrar movimiento", exact: true });
    for (const [role, name, option] of [
      ["combobox", "Tipo", "Salida"],
      ["combobox", "Almacén origen", "Almacén de prueba"],
      ["button", "Producto", "Producto de prueba PROD-123"],
      ["button", "Variante", "Variante de prueba VAR-123"],
    ]) {
      await sheet.getByRole(role, { name, exact: true }).click();
      await page.getByRole("option", { name: option, exact: true }).click();
    }
    const selector = sheet.getByRole("combobox", { name: "Lote", exact: true });
    const quantity = sheet.getByRole("spinbutton", { name: "Cantidad", exact: true });
    const submit = sheet.getByRole("button", { name: "Registrar", exact: true });
    await selector.click();
    await page.getByRole("option", { name: /^LOTE-ANTERIOR/ }).click();
    await quantity.fill("3");
    stage = "error";
    await page.evaluate(() => window.dispatchEvent(new Event("visibilitychange")));
    const retry = sheet.getByRole("button", { name: "Reintentar", exact: true });
    await retry.waitFor({ timeout: 18000 });
    await selector.getByText(chosen.lotNumber, { exact: true }).waitFor({ timeout: 5000 });
    await submit.press("Enter");
    await sheet.getByRole("alert").filter({ hasText: "Espera a que se confirme la lista de lotes." }).waitFor({ timeout: 5000 });

    stage = "retry";
    await retry.press("Enter");
    await sheet.getByRole("group", { name: "Lote", exact: true }).and(page.locator(":focus")).waitFor();
    await sheet.getByRole("status").filter({ hasText: "Cargando lotes…" }).waitFor();
    release.resolve();
    await selector.getByText("Lote no disponible", { exact: true }).waitFor();
    if (await selector.getAttribute("aria-invalid") !== "true" || await quantity.inputValue() !== "3" || attempts.length) {
      throw new Error("Se perdió el borrador o se envió un lote sin consultar.");
    }
    await page.keyboard.press("Tab");
    await selector.and(page.locator(":focus")).waitFor();
    await page.keyboard.press("Enter");
    await page.getByRole("option", { name: /^LOTE-ACTIVO/ }).click();
    await submit.press("Enter");
    await page.getByRole("dialog", { name: "Movimiento registrado", exact: true }).waitFor();
    if (attempts.length !== 1 || attempts[0].items[0].lotId !== replacement.id || attempts[0].items[0].quantity !== 3) {
      throw new Error("El movimiento no conservó el nuevo lote o la cantidad.");
    }
  } finally {
    release.resolve();
    await Promise.allSettled(requests);
    await page.unroute(mock);
    await page.unroute(lots);
    await page.unroute(endpoint);
  }
  return "Lote explícito, foco, cantidad y sustitución verificados a 320 px.";
}
