/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const { hostname, origin } = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(hostname)) throw new Error("Abre una demo local de Inventra.");
  const api = origin + "/api/v1/";
  const endpoint = api + "movements";
  const header = "x-inventra-movement-key";
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  async function call(path, options) {
    const response = await page.request.fetch(api + path, options);
    assert(response.ok(), path + " recibió HTTP " + response.status());
    if (response.status() !== 204) return response.json();
  }
  assert((await call("auth/me")).isDemo, "La prueba requiere una demo local.");
  const [warehouse] = (await call("warehouses")).filter(({ isActive }) => isActive);
  const sku = "CAMBIO-" + crypto.randomUUID().slice(0, 8);
  const prices = { costPriceCents: 125, salePriceCents: 200 };
  const product = (name, suffix, hasVariants = false) => call("products", {
    method: "POST",
    data: { name, sku: sku + suffix, hasVariants, hasLots: false, isActive: true, minStock: 0, maxStock: 100, ...prices },
  });
  const fixed = await product("Producto para conservar", "-FIJO");
  const target = await product("Producto que cambiará", "-CAMBIO", true);
  const replacement = await product("Producto de reemplazo", "-OTRO");
  const variant = (name, suffix) => ({ name, sku: sku + suffix, isActive: true, optionValueIds: [], ...prices });
  const originalData = variant("Variante que cambiará", "-VAR");
  const original = await call("product-variants/" + target.id, { method: "POST", data: originalData });
  const alternative = await call("product-variants/" + target.id, { method: "POST", data: variant("Variante alternativa", "-ALT") });
  const [fixedVariant] = await call("product-variants/" + fixed.id);
  const [replacementVariant] = await call("product-variants/" + replacement.id);
  const balance = (productId, variantId) => call("stocks/balance?" + new URLSearchParams({
    productId, variantId, warehouseId: warehouse.id,
  }));

  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto(origin + "/dashboard/operaciones/movimientos");
  await page.getByRole("button", { name: "Nuevo movimiento", exact: true }).press("Enter");
  const sheet = page.getByRole("dialog", { name: "Registrar movimiento", exact: true });
  const register = sheet.getByRole("button", { name: "Registrar", exact: true });
  const picker = (name, index) => sheet.getByRole("button", { name, exact: true }).nth(index);
  const quantity = (index) => sheet.getByRole("spinbutton", { name: "Cantidad", exact: true }).nth(index);
  const cost = (index) => sheet.getByRole("spinbutton", { name: "Costo unitario (S/)", exact: true }).nth(index);
  const reference = sheet.getByRole("textbox", { name: "Número de referencia", exact: true });
  async function chooseProduct(index, selected, selectedVariant) {
    await picker("Producto", index).press("Enter");
    await page.getByRole("combobox", { name: "Buscar producto", exact: true }).fill(selectedVariant.sku);
    await page.getByRole("option", { name: new RegExp(selected.name) }).click();
    await picker("Variante", index).filter({ hasText: selectedVariant.name }).waitFor();
  }
  const attempts = [];
  page.on("request", request => {
    if (request.url() === endpoint && request.method() === "POST") attempts.push(request.postDataJSON());
  });
  const post = () => page.waitForResponse(response => response.url() === endpoint && response.request().method() === "POST");
  async function checkConflict(response, field, id, code, message, index) {
    const key = response.request().postDataJSON().idempotencyKey;
    const issue = await response.json();
    assert(response.status() === 409 && response.headers()[header] === key &&
      issue.field === field && issue.productId === target.id && issue[field] === id && issue.code === code,
      "El rechazo no identificó la referencia enviada.");
    await sheet.getByRole("alert").filter({ hasText: message }).waitFor();
    const rejected = picker(field === "productId" ? "Producto" : "Variante", index);
    await rejected.and(page.locator(":focus")).waitFor();
    assert(await rejected.getAttribute("aria-invalid") === "true" && await register.isDisabled(),
      "La referencia rechazada quedó habilitada o sin marcar.");
    return key;
  }
  const destination = sheet.getByRole("combobox", { name: "Almacén destino", exact: true });
  await destination.and(page.locator(":enabled")).waitFor();
  await destination.press("Enter");
  await page.getByRole("option", { name: warehouse.name, exact: true }).click();
  await chooseProduct(0, fixed, fixedVariant);
  await quantity(0).fill("2");
  await cost(0).fill("1.25");
  await sheet.getByRole("button", { name: "Agregar ítem", exact: true }).press("Enter");
  await chooseProduct(1, target, original);
  await quantity(1).fill("4");
  await cost(1).fill("2.50");
  await reference.fill("Entrada con catálogo corregido");
  const before = (await call("movements")).length;
  await call("product-variants/" + original.id, { method: "PATCH", data: { ...originalData, isActive: false } });

  const unconfirmed = async route => {
    if (route.request().method() !== "POST") return route.continue();
    const response = await route.fetch();
    return route.fulfill({ status: response.status(), json: await response.json() });
  };
  await page.route(endpoint, unconfirmed);
  try {
    await register.press("Enter");
    await page.getByRole("dialog", { name: "Confirmar movimiento", exact: true })
      .getByRole("alert").filter({ hasText: "No se pudo confirmar el movimiento." }).waitFor();
  } finally {
    await page.unroute(endpoint, unconfirmed);
  }
  const retryResult = post();
  await page.getByRole("button", { name: "Reintentar el mismo movimiento", exact: true }).press("Enter");
  const rejectedVariantKey = await checkConflict(await retryResult, "variantId", original.id, "INACTIVE_MOVEMENT_CATALOG",
    "Elige una variante activa para esta entrada.", 1);
  assert(JSON.stringify(attempts[0]) === JSON.stringify(attempts[1]), "El reintento cambió el borrador o la clave original.");
  assert(await quantity(0).inputValue() === "2" && await cost(0).inputValue() === "1.25" &&
    await quantity(1).inputValue() === "4" && Number(await cost(1).inputValue()) === 2.5 &&
    await sheet.getByRole("button", { name: "Usar S/ 1.25 del catálogo", exact: true }).count() === 1,
    "El rechazo alteró los valores del borrador.");
  await register.press("Enter");
  await picker("Variante", 1).and(page.locator(":focus")).waitFor();
  assert(attempts.length === 2, "La hoja reenvió una variante rechazada.");
  await picker("Variante", 1).press("Enter");
  await page.getByRole("option", { name: new RegExp(alternative.name) }).click();
  assert(await quantity(1).inputValue() === "4" && await cost(1).inputValue() === "", "Cambiar la variante perdió la cantidad o mantuvo el costo.");
  await cost(1).fill("1.50");

  await call("products/" + target.id, { method: "DELETE" });
  const secondResult = post();
  await register.press("Enter");
  const rejectedProductKey = await checkConflict(await secondResult, "productId", target.id, "UNAVAILABLE_MOVEMENT_CATALOG",
    "El producto ya no está disponible.", 1);
  assert(rejectedProductKey !== rejectedVariantKey && (await call("movements")).length === before,
    "Las correcciones no generaron otra clave o el rechazo modificó el historial.");
  assert(await sheet.getByRole("link", { name: "Abrir ficha del producto", exact: true }).count() === 0,
    "La hoja enlazó un producto retirado.");
  assert(await sheet.evaluate(node => node.scrollWidth <= node.clientWidth), "El aviso desborda en móvil.");

  await chooseProduct(1, replacement, replacementVariant);
  assert(await quantity(1).inputValue() === "4" && await cost(1).inputValue() === "" &&
    await reference.inputValue() === "Entrada con catálogo corregido", "Se perdió el borrador al elegir el reemplazo.");
  await cost(1).fill("1.25");
  const saved = post();
  await register.press("Enter");
  const response = await saved;
  assert(response.status() === 201 && response.headers()[header] !== rejectedProductKey, "El borrador corregido no se guardó con una clave nueva.");
  await page.getByRole("dialog", { name: "Movimiento registrado", exact: true }).waitFor();
  assert((await balance(fixed.id, fixedVariant.id)).quantity === 2 &&
    (await balance(replacement.id, replacementVariant.id)).quantity === 4 && (await call("movements")).length === before + 1,
    "El inventario no refleja la entrada corregida.");
  return "Referencias rechazadas, borrador y corrección por teclado verificados a 320 px.";
}
