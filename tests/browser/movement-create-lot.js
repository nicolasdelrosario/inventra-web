/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const address = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(address.hostname) || !address.pathname.endsWith("/movimientos")) {
    throw new Error("Abre el listado local de movimientos con permiso para registrar entradas y lotes");
  }

  const position = {
    productId: "f12042ce-0ff7-47a8-ac82-49d8a45269ef",
    variantId: "a5214f10-fdc5-4717-acdb-541c278aee25",
    warehouseId: "622582b6-ab81-41c7-b3f8-8f2da6377443",
  };
  const lotId = "5d8ae998-39d5-4f64-94ab-95638355a3a6";
  let createdLot;
  let rejectedSearch = false;
  let movementRequests = 0;
  const requests = [];
  const fixtures = {
    "/api/v1/products/options": (query) => {
      const term = query.get("q");
      const product = { id: position.productId, name: "Producto de prueba", sku: "PROD-123", hasLots: true };
      if (query.has("id")) return [product];
      if (term === "VAR-123" && query.get("matchVariantSku") === "true") {
        return [{...product, matchedVariant: { id: position.variantId, name: "Estándar", sku: "VAR-123", isActive: true }}];
      }
      return term ? [] : [product, ...Array.from({ length: 19 }, (_, index) => ({
        id: `item-${index}`, name: `Otro producto ${index}`, sku: `ALT-${index}`, hasLots: false,
      }))];
    },
    ["/api/v1/product-variants/" + position.productId]: () => [
      { id: position.variantId, name: "Estándar", sku: "VAR-123", costPriceCents: 1250 },
      { id: "55410dbc-98e2-4235-be04-4efd11d8192c", name: "Otra variante", sku: "VAR-456", costPriceCents: 0 },
    ],
    "/api/v1/warehouses": () => [{ id: position.warehouseId, name: "Depósito de prueba", isActive: true }],
    "/api/v1/movements/lot-options": () => createdLot ? [createdLot] : [],
  };
  const fixtureRoute = (url) => url.origin === address.origin && Object.hasOwn(fixtures, url.pathname);
  const lots = address.origin + "/api/v1/lots";
  const movements = address.origin + "/api/v1/movements";
  await page.route(fixtureRoute, (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === "/api/v1/products/options" && url.searchParams.get("q") === "VAR-123" && !rejectedSearch) {
      rejectedSearch = true;
      return route.fulfill({ status: 503, json: { message: "Fallo temporal de prueba" } });
    }
    return route.fulfill({ json: fixtures[url.pathname](url.searchParams) });
  });
  await page.route(lots, (route) => {
    if (route.request().method() !== "POST") return route.continue();
    const submitted = route.request().postDataJSON();
    requests.push(submitted);
    if (requests.length === 1) {
      return route.fulfill({ status: 409, json: { message: "Ya existe un lote con ese número" } });
    }
    createdLot = { id: lotId, lotNumber: submitted.lotNumber, currentQuantity: 0, isExpired: false };
    return route.fulfill({ status: 201, json: createdLot });
  });
  await page.route(movements, (route) => {
    if (route.request().method() !== "POST") return route.continue();
    movementRequests++;
    return route.abort();
  });

  try {
    await page.reload();
    await page.getByRole("button", { name: "Nuevo movimiento", exact: true }).click();
    const entry = page.getByRole("dialog", { name: "Registrar movimiento" });
    await entry.getByRole("combobox", { name: "Almacén destino", exact: true }).click();
    await page.getByRole("option", { name: "Depósito de prueba", exact: true }).click();
    await entry.getByRole("button", { name: "Producto", exact: true }).press("Enter");
    const productSearch = page.getByRole("combobox", { name: "Buscar producto", exact: true });
    await page.getByRole("option", { name: /Producto de prueba.*PROD-123/ }).waitFor();
    await page.getByRole("listbox").hover();
    await page.mouse.wheel(0, 300);
    await page.waitForFunction(() => document.querySelector('[data-slot="command-list"]')?.scrollTop > 0);
    await productSearch.fill("sin coincidencias");
    await page.getByText("No se encontraron coincidencias.", { exact: true }).waitFor();
    await productSearch.fill("VAR-123");
    await page.getByRole("button", { name: "Reintentar", exact: true }).press("Enter");
    if (await productSearch.inputValue() !== "VAR-123" || !await productSearch.evaluate(input => input === document.activeElement)) {
      throw new Error("El reintento debe devolver el foco y conservar el SKU");
    }
    await page.getByRole("option", { name: /Producto de prueba.*PROD-123.*Variante Estándar.*VAR-123/ }).waitFor();
    await productSearch.press("Enter");
    const variant = entry.getByRole("button", { name: "Variante", exact: true });
    await variant.filter({ hasText: /Estándar.*VAR-123/ }).waitFor();
    await variant.press("Enter");
    const variantSearch = page.getByRole("combobox", { name: "Buscar variante", exact: true });
    await variantSearch.fill("VAR-123");
    await page.getByRole("option", { name: /Estándar.*VAR-123/ }).waitFor();
    await variantSearch.press("Enter");
    const quantity = entry.getByRole("spinbutton", { name: "Cantidad", exact: true });
    await quantity.fill("3");
    const cost = entry.getByRole("spinbutton", { name: "Costo unitario (S/)", exact: true });
    if (await cost.inputValue() !== "") throw new Error("Se aplicó el costo sin confirmación");
    await entry.getByRole("button", { name: /^Usar .*del catálogo$/ }).press("Enter");
    if (await cost.inputValue() !== "12.5") throw new Error("El costo de catálogo debe copiarse en soles");
    await cost.fill("11.95");
    await entry.getByRole("button", { name: "Crear lote", exact: true }).click();
    const sheet = page.getByRole("dialog", { name: "Crear lote", exact: true });
    if (await sheet.getByRole("combobox").count()) throw new Error("La posición del lote se puede cambiar");
    const number = sheet.getByRole("textbox", { name: "Número de lote", exact: true });
    await number.fill("NÚMERO-DUPLICADO");
    await sheet.getByRole("button", { name: "Crear", exact: true }).click();
    await sheet.getByRole("alert").filter({ hasText: "Ya existe un lote" }).waitFor();
    if (await number.inputValue() !== "NÚMERO-DUPLICADO") throw new Error("Se perdió el borrador del lote");
    await number.fill("LOTE-CORREGIDO");
    await sheet.getByRole("button", { name: "Crear", exact: true }).click();
    await sheet.waitFor({ state: "hidden" });
    if (await quantity.inputValue() !== "3" || await cost.inputValue() !== "11.95" || movementRequests || requests.length !== 2 ||
        requests.some((request) => Object.entries(position).some(([key, value]) => request[key] !== value))) {
      throw new Error("El alta cambió el borrador, la posición o el estado del movimiento");
    }
    await entry.getByRole("combobox", { name: "Lote", exact: true }).click();
    await page.getByRole("option", { name: "LOTE-CORREGIDO", exact: true }).click();
    await entry.getByRole("button", { name: "Variante", exact: true }).click();
    await page.getByRole("option", { name: /Otra variante.*VAR-456/ }).click();
    if (await cost.inputValue() !== "" || await quantity.inputValue() !== "3") {
      throw new Error("Cambiar la variante debe limpiar el costo y conservar la cantidad");
    }
    await entry.getByRole("button", { name: "Cancelar", exact: true }).click();
  } finally {
    await page.unroute(fixtureRoute);
    await page.unroute(lots);
    await page.unroute(movements);
  }
  return "Alta de lote, recuperación del duplicado y costo de catálogo de la entrada verificados";
}
