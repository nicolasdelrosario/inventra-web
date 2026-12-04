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
  let movementRequests = 0;
  const requests = [];
  const fixtures = {
    "/api/v1/products": () => [{ id: position.productId, name: "Producto de prueba", hasLots: true }],
    ["/api/v1/product-variants/" + position.productId]: () => [
      { id: position.variantId, name: "Estándar", costPriceCents: 1250 },
      { id: "55410dbc-98e2-4235-be04-4efd11d8192c", name: "Otra variante", costPriceCents: 0 },
    ],
    "/api/v1/warehouses": () => [{ id: position.warehouseId, name: "Depósito de prueba" }],
    "/api/v1/movements/lot-options": () => createdLot ? [createdLot] : [],
  };
  const fixtureRoute = (url) => url.origin === address.origin && Object.hasOwn(fixtures, url.pathname);
  const lots = address.origin + "/api/v1/lots";
  const movements = address.origin + "/api/v1/movements";
  await page.route(fixtureRoute, (route) => route.fulfill({ json: fixtures[new URL(route.request().url()).pathname]() }));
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
    for (const [label, option] of [["Almacén destino", "Depósito de prueba"], ["Producto", "Producto de prueba"], ["Variante", "Estándar"]]) {
      await entry.getByRole("combobox", { name: label, exact: true }).click();
      await page.getByRole("option", { name: option, exact: true }).click();
    }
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
    await entry.getByRole("combobox", { name: "Variante", exact: true }).click();
    await page.getByRole("option", { name: "Otra variante", exact: true }).click();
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
