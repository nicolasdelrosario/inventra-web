/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar la recuperación.");
  }

  const api = origin + "/api/v1";
  async function request(method, path, data) {
    const response = await page.request.fetch(api + path, { method, data });
    if (!response.ok()) throw new Error(`${method} ${path}: ${response.status()} ${await response.text()}`);
    if (response.status() !== 204) return response.json();
  }
  if (!(await request("GET", "/auth/me")).isDemo) throw new Error("La prueba requiere una demo.");

  const marker = Date.now().toString();
  const [warehouses, suppliers] = await Promise.all([
    request("GET", "/warehouses"),
    request("GET", "/suppliers"),
  ]);
  const warehouse = warehouses.find(({ isActive }) => isActive);
  const supplier = suppliers.find(({ isActive }) => isActive);
  const names = ["Con lote", "Completada en paralelo", "Por recibir"].map((label) => label + " " + marker);
  const catalog = await Promise.all(names.map(async (name, index) => {
    const product = await request("POST", "/products", {
      name, sku: `RECEP-${marker}-${index}`, hasLots: index === 0, hasVariants: false,
      minStock: 0, maxStock: 0, costPriceCents: 100, salePriceCents: 200, isActive: true,
    });
    const [variant] = await request("GET", "/product-variants/" + product.id);
    return { productId: product.id, variantId: variant.id, unitCostCents: 100, orderedQuantity: 3 };
  }));
  const lot = await request("POST", "/lots", {
    productId: catalog[0].productId, variantId: catalog[0].variantId, warehouseId: warehouse.id,
    lotNumber: "Único " + marker, manufactureDate: null, expirationDate: null,
  });
  const draft = await request("POST", "/purchase-orders", {
    supplierId: supplier.id, warehouseId: warehouse.id, items: catalog,
  });
  const order = "/purchase-orders/" + draft.id;
  await request("POST", order + "/send", { expectedUpdatedAt: draft.updatedAt });
  const detail = await request("GET", order);
  const completed = detail.items.find(({ productName }) => productName === names[1]);
  const receipt = order + "/receive";

  await page.setViewportSize({ width: 320, height: 720 });
  const detailUrl = origin + "/dashboard/operaciones/ordenes/" + draft.id;
  await page.goto(detailUrl);
  const line = (index) => page.getByRole("group", { name: new RegExp("^" + names[index]) });
  const quantity = (index) => line(index).getByRole("spinbutton", { name: "Cantidad recibida", exact: true });
  const submit = page.getByRole("button", { name: "Registrar recepción", exact: true });
  const retry = page.getByRole("button", { name: "Reintentar recepción", exact: true });
  const requests = [];
  const resumeRefresh = Promise.withResolvers();
  let refreshing;
  const refreshRoute = (url) => url.origin + url.pathname === api + order + "/receipt-options";
  await page.route(api + receipt, (route) => {
    requests.push(route.request().postDataJSON());
    return requests.length === 1 ? route.abort("failed") : route.continue();
  });
  try {
    await line(0).getByRole("combobox", { name: "Lote", exact: true }).click();
    await page.getByRole("option", { name: new RegExp("^" + lot.lotNumber) }).click();
    for (const index of [0, 1, 2]) await quantity(index).fill("2");
    await submit.press("Enter");
    await page.getByRole("alert").filter({ hasText: "No se pudo confirmar la recepción" }).waitFor();
    await request("DELETE", "/lots/" + lot.id);
    await request("POST", receipt, {
      idempotencyKey: crypto.randomUUID(),
      items: [{ purchaseOrderItemId: completed.id, quantity: 3, lotId: null }],
    });
    await page.reload({ waitUntil: "networkidle" });
    await retry.waitFor();
    await page.route(refreshRoute, (route) => {
      refreshing = resumeRefresh.promise.then(() => route.continue());
      return refreshing;
    });
    const conflict = page.waitForResponse((response) =>
      response.url() === api + receipt && response.request().method() === "POST");
    await retry.press("Enter");
    const rejected = await conflict;
    if (rejected.status() !== 409 ||
      rejected.headers()["x-inventra-purchase-receipt-request"] !== `${draft.id}:${requests[1].idempotencyKey}`) {
      throw new Error("El servidor no confirmó el rechazo de la recepción pendiente.");
    }
    await page.getByRole("button", { name: "Actualizando orden…", exact: true }).waitFor();
    resumeRefresh.resolve();
    await submit.waitFor();
    await line(0).getByText(/Aún no hay lotes/).waitFor();
    const unavailableLot = lot.lotNumber + " · No disponible";
    await line(0).getByText(unavailableLot, { exact: true }).waitFor({ timeout: 5000 });
    if (await quantity(0).count() !== 1 || await quantity(1).count() !== 1) {
      throw new Error("La recuperación ocultó cantidades de partidas que ya no se pueden recibir.");
    }
    for (const index of [0, 1, 2]) {
      if (await quantity(index).inputValue() !== "2") throw new Error("Cambió la cantidad recuperada.");
    }
    await line(1).getByRole("alert").filter({ hasText: "Esta partida ya está completa." }).waitFor();
    if (!await submit.isDisabled()) throw new Error("Se puede enviar una recepción con cantidades incompatibles.");
    await quantity(1).fill("0");
    if (!await submit.isDisabled()) throw new Error("Se omitió la cantidad de la partida que se quedó sin lotes.");
    await quantity(0).fill("0");
    if (await submit.isDisabled()) throw new Error("No se puede continuar solo con las partidas elegidas.");
    await quantity(0).fill("2");

    const replacementNumber = "Reemplazo " + marker;
    await line(0).getByRole("button", { name: "Crear lote", exact: true }).press("Enter");
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("textbox", { name: "Número de lote", exact: true }).fill(replacementNumber);
    const creation = page.waitForResponse((response) =>
      response.url() === api + "/lots" && response.request().method() === "POST");
    await dialog.getByRole("button", { name: "Crear", exact: true }).press("Enter");
    const replacement = await creation;
    if (!replacement.ok()) throw new Error("No se pudo crear el lote de reemplazo.");
    const { id: replacementId } = await replacement.json();
    const lotPicker = line(0).getByRole("combobox", { name: "Lote", exact: true });
    await lotPicker.getByText(unavailableLot, { exact: true }).waitFor();
    if (await quantity(0).inputValue() !== "2") throw new Error("Se perdió la cantidad al crear el lote.");
    await line(0).getByRole("alert").filter({ hasText: "Elige otro lote o deja la cantidad en cero." }).waitFor();
    if (await lotPicker.getAttribute("aria-invalid") !== "true" || !await submit.isDisabled() || requests.length !== 2) {
      throw new Error("La recepción permite reenviar el lote retirado.");
    }
    await lotPicker.click();
    await page.getByRole("option", { name: new RegExp("^" + replacementNumber) }).click();
    await submit.press("Enter");
    await page.getByRole("status").filter({ hasText: "Recepción confirmada." }).waitFor();

    const current = await request("GET", order);
    const received = names.map((name) => current.items.find(({ productName }) => productName === name).receivedQuantity);
    if (JSON.stringify(received) !== "[2,3,2]" || requests.length !== 3 ||
      JSON.stringify(requests[0]) !== JSON.stringify(requests[1]) ||
      requests[2].idempotencyKey === requests[0].idempotencyKey || requests[2].items.length !== 2 ||
      !requests[2].items.some(({ lotId, quantity }) => lotId === replacementId && quantity === 2)) {
      throw new Error("La corrección no registró las partidas elegidas y el lote nuevo con una clave nueva.");
    }
  } finally {
    resumeRefresh.resolve();
    await refreshing;
    await page.unroute(refreshRoute);
    await page.unroute(api + receipt);
  }
  return "Cantidades recuperadas, resolución explícita y recepción parcial verificada.";
}
