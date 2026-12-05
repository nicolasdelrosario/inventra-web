/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar la campana.");
  }
  const api = origin + "/api/v1/";
  async function read(route) {
    const response = await page.request.get(api + route);
    if (!response.ok()) throw new Error(`${route} respondió con ${response.status()}.`);
    return response.json();
  }
  if (!(await read("auth/me")).isDemo) throw new Error("La prueba requiere una demo local nueva.");
  page.setDefaultTimeout(12000);

  const name = "Botella reutilizable";
  const warehouseName = "Almacén Central";
  const alerts = await read("inventory-alerts");
  const lowStock = alerts.find((alert) => alert.type === "stock_low" && alert.productName === name);
  if (!lowStock || lowStock.isRead) throw new Error("La demo requiere la alerta sin leer de la botella.");
  const amount = lowStock.minStock - lowStock.quantity;
  if (amount <= 0) throw new Error("Falta un saldo inferior al mínimo.");
  const unread = alerts.filter((alert) => !alert.isRead).length;
  const badge = (count) => page.getByRole("link", {
    name: count ? `Notificaciones, ${count} ${count === 1 ? "alerta" : "alertas"} sin leer` : "Notificaciones",
    exact: true,
  });

  await page.setViewportSize({ width: 390, height: 850 });
  await page.goto(origin + "/dashboard/operaciones/movimientos");
  await badge(unread).waitFor();
  await page.getByRole("button", { name: "Nuevo movimiento", exact: true }).press("Enter");
  const form = page.getByRole("dialog", { name: "Registrar movimiento", exact: true });
  await form.getByRole("combobox", { name: "Almacén destino", exact: true }).click();
  await page.getByRole("option", { name: warehouseName, exact: true }).click();
  await form.getByRole("button", { name: "Producto", exact: true }).click();
  await page.getByRole("combobox", { name: "Buscar producto", exact: true }).fill("DEMO-BOT-750");
  await page.getByRole("option", { name: /Botella reutilizable/ }).click();
  await form.getByRole("button", { name: "Variante", exact: true }).click();
  await page.getByRole("option", { name: /Azul/ }).click();
  await form.getByRole("spinbutton", { name: "Cantidad", exact: true }).fill(String(amount));
  await form.getByRole("spinbutton", { name: "Costo unitario (S/)", exact: true }).fill("8");
  const marker = Date.now();
  await form.getByRole("textbox", { name: "Número de referencia", exact: true }).fill(`CAMPANA-ENTRADA-${marker}`);

  let release;
  const hold = new Promise(resolve => { release = resolve; });
  const countUrl = api + "inventory-alerts/unread-count";
  await page.route(countUrl, async (route) => {
    await hold;
    await route.continue();
  });
  try {
    await form.getByRole("button", { name: "Registrar", exact: true }).press("Enter");
    const receipt = page.getByRole("dialog", { name: "Movimiento registrado", exact: true });
    await receipt.getByRole("button", { name: "Cerrar", exact: true }).press("Enter");
    await badge(unread).waitFor();
  } finally {
    release();
    await page.unrouteAll({ behavior: "wait" });
  }
  await badge(unread - 1).waitFor();

  const warehouses = await read("warehouses");
  const warehouse = warehouses.find((item) => item.name === warehouseName);
  const variants = await read("product-variants/" + lowStock.productId);
  const variant = variants.find((item) => item.sku === "DEMO-BOT-750-A");
  if (!warehouse || !variant) throw new Error("Falta la posición de stock de la demo.");
  const next = await page.request.post(api + "movements", { data: {
    type: "exit", reason: "sale", referenceNumber: `CAMPANA-SALIDA-${marker}`,
    warehouseOriginId: warehouse.id,
    items: [{ productId: lowStock.productId, variantId: variant.id, quantity: amount }],
  } });
  if (next.status() !== 201) throw new Error("No se confirmó la salida de prueba.");
  await page.reload();
  await badge(unread).waitFor();
  const reactivated = (await read("inventory-alerts")).find((alert) => alert.id === lowStock.id);
  if (!reactivated || reactivated.isRead || reactivated.lastTriggeredAt <= lowStock.lastTriggeredAt) {
    throw new Error("El aviso debe reactivarse como sin leer cuando vuelve a bajar el stock.");
  }

  return "El contador cambia tras un movimiento confirmado y detecta la reactivación al volver a consultarse.";
}
