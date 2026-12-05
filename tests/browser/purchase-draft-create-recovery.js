/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) throw new Error("Abre una demo local de Inventra.");
  const api = new URL("/api/v1/", base).href;
  const orders = api + "purchase-orders";
  const keyHeader = "x-inventra-purchase-order-create-key";
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const read = async url => {
    const response = await page.request.get(url);
    assert(response.ok(), "No se pudo consultar la demo local.");
    return response.json();
  };
  assert((await read(api + "auth/me")).isDemo, "La prueba requiere una demo local nueva.");
  const [variant] = await read(orders + "/variant-options");
  const source = (await read(orders)).find(order => order.supplierId && order.warehouseId);
  assert(variant && source, "Faltan referencias de compra en la demo.");
  await page.setViewportSize({ width: 320, height: 820 });
  await page.goto(new URL("/dashboard/operaciones/ordenes/nueva?q=prueba", base).href);
  await page.getByLabel("Proveedor", { exact: true }).selectOption(source.supplierId);
  await page.getByLabel("Almacén", { exact: true }).selectOption(source.warehouseId);
  await page.getByRole("button", { name: "Variante", exact: true }).press("Enter");
  const search = page.getByRole("combobox", { name: "Buscar variante", exact: true });
  await search.fill(variant.sku);
  await page.getByRole("option").filter({ hasText: variant.sku }).waitFor();
  await search.press("Enter");
  const cost = page.getByLabel("Costo unitario (S/)", { exact: true });
  await cost.fill("9.12");
  const notes = page.getByRole("textbox", { name: "Notas", exact: true });
  const text = "Compra de prueba con respuesta perdida";
  await notes.fill(text);

  const requests = [];
  const savedOrders = [];
  let rejectedKey;
  const capture = async route => {
    if (route.request().method() !== "POST") return route.continue();
    const request = route.request().postDataJSON();
    if (!rejectedKey) {
      rejectedKey = request.idempotencyKey;
      const rejected = await route.fetch({ postData: {
        ...request, warehouseId: "e379c4d5-3be1-4f61-9ec3-f23e45494a2f",
      } });
      assert(rejected.status() === 400 && rejected.headers()[keyHeader] === rejectedKey,
        "El servicio no identificó el rechazo de la solicitud.");
      return route.fulfill({ response: rejected });
    }
    requests.push(request);
    const response = await route.fetch();
    assert(response.status() === 201 && response.headers()[keyHeader] === request.idempotencyKey,
      "El servicio no confirmó la clave de la solicitud.");
    const saved = await response.json();
    savedOrders.push(saved);
    if (requests.length === 1) return route.abort("failed");
    if (requests.length === 2) return route.fulfill({ status: 201, json: saved });
    return route.fulfill({ response });
  };
  await page.route(orders, capture);
  try {
    const retry = page.getByRole("button", { name: "Reintentar guardado", exact: true });
    const unconfirmed = page.getByRole("alert").filter({ hasText: "No se pudo confirmar el guardado." });
    const create = page.getByRole("button", { name: "Crear borrador", exact: true });
    await create.press("Enter");
    await page.getByRole("alert").filter({ hasText: "Proveedor o almacén no encontrado" }).waitFor();
    await cost.fill("9.13");
    assert(await notes.inputValue() === text, "El rechazo confirmado borró el contenido.");
    await create.press("Enter");
    await unconfirmed.waitFor();
    assert(await notes.inputValue() === text && await notes.isDisabled() && await cost.inputValue() === "9.13",
      "La desconexión perdió los datos pendientes.");
    assert(await retry.evaluate(button => button === document.activeElement), "El foco no quedó en el reintento.");
    const secondAttempt = page.waitForResponse(response => response.url() === orders);
    await retry.press("Enter");
    await secondAttempt;
    await unconfirmed.waitFor();
    assert(await retry.count() === 1, "Se aceptó una respuesta sin clave de confirmación.");
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "El formulario desborda a 320 px.");
    await retry.press("Enter");
    await page.waitForURL(url => url.pathname.endsWith("/ordenes/" + savedOrders[0]?.id) && url.searchParams.get("q") === "prueba");
    assert(requests.length === 3 && requests.every(request => JSON.stringify(request) === JSON.stringify(requests[0])),
      "El reintento cambió la clave o el contenido.");
    assert(requests[0].idempotencyKey !== rejectedKey, "La corrección reutilizó la clave rechazada.");
    assert(savedOrders.every(order => order.id === savedOrders[0].id && order.number === savedOrders[0].number),
      "Se creó otra orden durante el reintento.");
    const persisted = (await read(orders)).filter(order => order.notes === text);
    assert(persisted.length === 1, "La empresa conserva borradores duplicados.");
    const detail = await read(orders + "/" + persisted[0].id);
    assert(detail.items.length === 1 && detail.items[0].unitCostCents === 913, "El contenido guardado es distinto del original.");
  } finally {
    await page.unroute(orders, capture);
  }
};
