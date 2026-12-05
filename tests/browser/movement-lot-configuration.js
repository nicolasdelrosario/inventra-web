/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const address = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(address.hostname) || !address.pathname.endsWith("/movimientos")) {
    throw new Error("Abre el listado local de movimientos con permiso para registrar uno");
  }

  const productId = "379c50d8-3da9-480d-8a5c-9b6df81bc7b6";
  const variantId = "a088be5b-12b2-43f6-adac-98abeea8a6df";
  const warehouseId = "17c6d861-3eba-440e-ad7b-f8183424138c";
  const lotId = "c93e61ee-60e5-4747-bf9e-1007fb0eefb3";
  let hasLots = true;
  const requests = [];
  const fixtures = {
    "/api/v1/products/options": () => [{ id: productId, name: "Producto de prueba", sku: "PROD-123", hasLots }],
    ["/api/v1/product-variants/" + productId]: () => [{ id: variantId, name: "Variante de prueba", sku: "VAR-123" }],
    "/api/v1/warehouses": () => [{ id: warehouseId, name: "Almacén de prueba", isActive: true }],
    "/api/v1/movements/lot-options": () => [{ id: lotId, lotNumber: "LOTE-PRUEBA" }],
  };
  const fixtureRoute = (url) => url.origin === address.origin && Object.hasOwn(fixtures, url.pathname);
  const endpoint = address.origin + "/api/v1/movements";
  await page.route(fixtureRoute, (route) => route.fulfill({ json: fixtures[new URL(route.request().url()).pathname]() }));
  await page.route(endpoint, (route) => {
    if (route.request().method() !== "POST") return route.continue();
    requests.push(route.request().postDataJSON());
    const headers = { "x-inventra-movement-key": requests.at(-1).idempotencyKey };
    if (requests.length === 1) {
      hasLots = false;
      return route.fulfill({ status: 400, headers, json: { message: "El producto ya no se gestiona por lotes. Revisa la partida." } });
    }
    if (requests.length === 2) return route.abort("failed");
    return route.fulfill({ status: 201, headers, json: { id: productId } });
  });

  try {
    await page.reload();
    await page.getByRole("button", { name: "Nuevo movimiento", exact: true }).click();
    const sheet = page.getByRole("dialog", { name: "Registrar movimiento" });
    for (const [role, label, option] of [
      ["combobox", "Almacén destino", "Almacén de prueba"],
      ["button", "Producto", "Producto de prueba PROD-123"],
      ["button", "Variante", "Variante de prueba VAR-123"],
      ["combobox", "Lote", "LOTE-PRUEBA"],
    ]) {
      await sheet.getByRole(role, { name: label, exact: true }).click();
      await page.getByRole("option", { name: option, exact: true }).click();
    }
    const quantity = sheet.getByRole("spinbutton", { name: "Cantidad", exact: true });
    const submit = sheet.getByRole("button", { name: "Registrar", exact: true });
    await quantity.fill("2");
    await submit.click();
    await sheet.getByRole("alert").filter({ hasText: "ya no se gestiona por lotes" }).waitFor();
    await sheet.getByRole("combobox", { name: "Lote", exact: true }).waitFor({ state: "hidden" });
    if (await quantity.inputValue() !== "2") throw new Error("Se perdió la cantidad editada");
    await submit.click();
    const pending = page.getByRole("dialog", { name: "Confirmar movimiento", exact: true });
    await pending.getByRole("alert").filter({ hasText: "No se pudo confirmar el movimiento" }).waitFor();
    await page.reload();
    await page.getByRole("button", { name: "Movimiento pendiente", exact: true }).click();
    await pending.getByText("Entrada · 1 partida", { exact: true }).waitFor();
    await pending.getByRole("button", { name: "Reintentar el mismo movimiento", exact: true }).press("Enter");
    const receipt = page.getByRole("dialog", { name: "Movimiento registrado", exact: true });
    const link = receipt.getByRole("link", { name: "Ver movimiento", exact: true });
    if (await link.getAttribute("href") !== address.pathname + "/" + productId) {
      throw new Error("La confirmación enlaza otro movimiento");
    }
    await receipt.getByRole("button", { name: "Cerrar", exact: true }).click();
    await page.getByRole("button", { name: "Nuevo movimiento", exact: true }).waitFor();

    if (requests.length !== 3 || requests[0].items[0].lotId !== lotId ||
        requests[1].items[0].lotId !== null || requests[1].items[0].quantity !== 2 ||
        !requests[1].idempotencyKey || requests[0].idempotencyKey === requests[1].idempotencyKey) {
      throw new Error("La entrada corregida aún contiene el lote anterior o perdió la cantidad");
    }
    if (JSON.stringify(requests[1]) !== JSON.stringify(requests[2])) {
      throw new Error("El reintento cambió los datos o la clave del movimiento");
    }
  } finally {
    await page.unroute(fixtureRoute);
    await page.unroute(endpoint);
  }
  return "Corrección de lotes, reintento tras recarga y confirmación del movimiento verificados";
}
