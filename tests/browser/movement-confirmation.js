/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) throw new Error("Abre una demo local.");
  const api = new URL("/api/v1/", base).href;
  const endpoint = api + "movements";
  const listPath = "/dashboard/operaciones/movimientos";
  const header = "x-inventra-movement-key";
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  async function read(path) {
    const response = await page.request.get(api + path);
    assert(response.ok(), "Falló la consulta de prueba: " + path);
    return response.json();
  }
  assert((await read("auth/me")).isDemo, "La prueba requiere una demo local nueva.");
  const [warehouse] = (await read("warehouses")).filter(({ isActive }) => isActive);
  const unrelatedId = (await read("movements"))[0].id;
  const name = "Producto para confirmar movimiento";
  const sku = "MOV-CONFIRMACION";
  const created = await page.request.post(api + "products", {
    data: {
      name, sku, hasLots: false, hasVariants: false, isActive: true,
      minStock: 0, maxStock: 100, costPriceCents: 125, salePriceCents: 200,
    },
  });
  assert(created.ok(), "No se pudo crear el producto de prueba.");
  const product = await created.json();
  const [variant] = await read("product-variants/" + product.id);
  const position = { productId: product.id, variantId: variant.id, warehouseId: warehouse.id };
  const balance = () => read("stocks/balance?" + new URLSearchParams(position));

  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto(new URL(listPath, base).href);
  const trigger = page.getByRole("button", { name: "Nuevo movimiento", exact: true });
  const entry = page.getByRole("dialog", { name: "Registrar movimiento", exact: true });
  const reference = entry.getByRole("textbox", { name: "Número de referencia", exact: true });
  const register = entry.getByRole("button", { name: "Registrar", exact: true });
  const firstReference = "ENTRADA-CONFIRMACION";

  async function fillEntry(number, quantity) {
    await trigger.press("Enter");
    await entry.getByRole("combobox", { name: "Almacén destino", exact: true }).click();
    await page.getByRole("option", { name: warehouse.name, exact: true }).click();
    await entry.getByRole("button", { name: "Producto", exact: true }).click();
    await page.getByRole("combobox", { name: "Buscar producto", exact: true }).fill(sku);
    await page.getByRole("option", { name: new RegExp(name) }).click();
    await entry.getByRole("button", { name: "Variante", exact: true }).click();
    await page.getByRole("option", { name: new RegExp(variant.name) }).click();
    await entry.getByRole("spinbutton", { name: "Cantidad", exact: true }).fill(String(quantity));
    await entry.getByRole("spinbutton", { name: "Costo unitario (S/)", exact: true }).fill("1.25");
    await reference.fill(number);
  }

  const requests = [];
  let savedId;
  const simulateUncertainResponses = async (route) => {
    if (route.request().method() !== "POST") return route.continue();
    const data = route.request().postDataJSON();
    requests.push(data);
    const response = await route.fetch();
    assert(response.status() === 201 && response.headers()[header] === data.idempotencyKey,
      "La API no confirmó la clave original.");
    const { id } = await response.json();
    savedId ??= id;
    assert(id === savedId && id !== unrelatedId, "El reintento devolvió otro movimiento.");
    if (requests.length === 1) {
      return route.fulfill({ status: 200, headers: { [header]: data.idempotencyKey }, json: { id: unrelatedId } });
    }
    if (requests.length === 2) {
      return route.fulfill({ status: 201, headers: { [header]: unrelatedId }, json: { id: unrelatedId } });
    }
    if (requests.length === 3) {
      return route.fulfill({ status: 409, json: { field: "referenceNumber", message: "Rechazo sin confirmar" } });
    }
    return route.fulfill({ response });
  };

  const pending = page.getByRole("dialog", { name: "Confirmar movimiento", exact: true });
  const uncertain = pending.getByRole("alert").filter({ hasText: "No se pudo confirmar el movimiento." });
  const retry = pending.getByRole("button", { name: "Reintentar el mismo movimiento", exact: true });
  const receipt = page.getByRole("dialog", { name: "Movimiento registrado", exact: true });
  const close = (dialog) => dialog.getByRole("button", { name: "Cerrar", exact: true });
  const focused = (locator) => locator.evaluate(element => element === document.activeElement);
  const waitForFocus = async (locator) => {
    const element = await locator.elementHandle();
    await page.waitForFunction(node => node === document.activeElement, element);
    await element.dispose();
  };

  await fillEntry(firstReference, 4);
  await page.route(endpoint, simulateUncertainResponses);
  try {
    await register.press("Enter");
    await uncertain.waitFor();
    assert((await balance()).quantity === 4, "La primera solicitud no actualizó el saldo.");
    await close(pending).press("Enter");
    const pendingTrigger = page.getByRole("button", { name: "Movimiento pendiente", exact: true });
    await waitForFocus(pendingTrigger);
    await page.reload();
    await pendingTrigger.press("Enter");
    await pending.getByText(firstReference, { exact: true }).waitFor();
    await pending.getByText(warehouse.name, { exact: true }).waitFor();
    assert(await pending.evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth), "La hoja desborda a 320 px.");
    for (const expectedStatus of [201, 409]) {
      const attempt = page.waitForResponse(result => result.url() === endpoint && result.request().method() === "POST");
      await retry.press("Enter");
      assert((await attempt).status() === expectedStatus, "El reintento no recibió la respuesta de prueba.");
      await uncertain.waitFor();
      assert(await focused(retry), "El reintento perdió el foco.");
    }
    await retry.press("Enter");
    const link = receipt.getByRole("link", { name: "Ver movimiento", exact: true });
    assert(await link.getAttribute("href") === listPath + "/" + savedId, "La hoja enlaza otro movimiento.");
    assert(requests.length === 4 && requests.every(request => JSON.stringify(request) === JSON.stringify(requests[0])),
      "Se cambiaron los datos o la clave del reintento.");
    assert((await balance()).quantity === 4, "Los reintentos modificaron el saldo otra vez.");
    await close(receipt).press("Enter");
    await waitForFocus(trigger);
  } finally {
    await page.unroute(endpoint, simulateUncertainResponses);
  }

  await fillEntry(firstReference, 6);
  const rejected = page.waitForResponse(result => result.url() === endpoint && result.request().method() === "POST");
  await register.press("Enter");
  const conflict = await rejected;
  const rejectedKey = conflict.request().postDataJSON().idempotencyKey;
  assert(conflict.status() === 409 && conflict.headers()[header] === rejectedKey,
    "La API no identificó el rechazo por referencia duplicada.");
  await waitForFocus(reference);
  assert(await reference.inputValue() === firstReference &&
    await entry.getByRole("spinbutton", { name: "Cantidad", exact: true }).inputValue() === "6",
    "El rechazo perdió valores editados.");
  await reference.fill(firstReference + "-CORREGIDA");
  const corrected = page.waitForResponse(result => result.url() === endpoint && result.request().method() === "POST");
  await register.press("Enter");
  const confirmed = await corrected;
  assert(confirmed.status() === 201 && confirmed.headers()[header] !== rejectedKey &&
    confirmed.headers()[header] === confirmed.request().postDataJSON().idempotencyKey,
    "La corrección no generó otra clave.");
  await receipt.waitFor();
  assert((await balance()).quantity === 10, "El saldo final no coincide con los dos registros confirmados.");

  const { idempotencyKey, ...legacy } = requests[0];
  const withoutKey = await page.request.post(endpoint, {
    data: { ...legacy, referenceNumber: firstReference + "-API" },
  });
  assert(idempotencyKey && withoutKey.status() === 201 && !withoutKey.headers()[header],
    "Cambió el contrato del cliente sin clave.");
}
