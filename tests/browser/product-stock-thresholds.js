/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const { hostname, origin } = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(hostname)) throw new Error("Abre una demo local de Inventra");
  const path = "/dashboard/inventario/productos";
  const api = "/api/v1/products";
  const fields = {
    name: "Producto de prueba de stock",
    sku: `UMBRAL-${Date.now()}`,
    minStock: 0,
    maxStock: 0,
    costPriceCents: 510,
    salePriceCents: 1000,
    hasVariants: false,
    hasLots: false,
    isActive: true,
  };
  const waitForWrite = (method, route) => page.waitForResponse(response =>
    response.request().method() === method && new URL(response.url()).pathname === route);

  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(origin + path);
  await page.getByText(/Estás en una demo temporal/).waitFor();
  const invalidCreate = await page.request.post(origin + api, {
    data: { ...fields, sku: fields.sku + "-INVAL", minStock: 5, maxStock: 3 },
  });
  if (invalidCreate.status() !== 422) throw new Error("El servicio aceptó crear un rango invertido");

  await page.getByRole("button", { name: "Nuevo producto", exact: true }).press("Enter");
  const create = page.getByRole("dialog", { name: "Crear producto", exact: true });
  await create.getByRole("textbox", { name: "Nombre", exact: true }).fill(fields.name);
  await create.getByRole("textbox", { name: "SKU", exact: true }).fill(fields.sku);
  await create.getByRole("textbox", { name: "Precio de costo (S/)", exact: true }).fill("5.10");
  await create.getByRole("textbox", { name: "Precio de venta (S/)", exact: true }).fill("10.00");
  const creation = waitForWrite("POST", api);
  await create.getByRole("button", { name: "Crear", exact: true }).press("Enter");
  const created = await creation;
  if (created.status() !== 201) throw new Error("El alta rechazó los niveles iniciales de stock");
  const { id, minStock, maxStock } = await created.json();
  if (minStock !== 0 || maxStock !== 0) throw new Error("El alta no conservó los niveles sin configurar");
  await create.waitFor({ state: "hidden" });

  await page.goto(`${origin + path}/${id}`);
  const detail = page.getByRole("main");
  await detail.getByText("Alerta desactivada", { exact: true }).waitFor();
  await detail.getByText("Sin configurar", { exact: true }).waitFor();
  const lowStockAlert = async () => {
    const result = await page.request.get(`${origin}/api/v1/inventory-alerts`);
    if (!result.ok()) throw new Error("No se pudieron consultar las alertas de la demo");
    return (await result.json()).find(alert => alert.type === "stock_low" && alert.productId === id);
  };
  if (await lowStockAlert()) throw new Error("Un mínimo de cero generó una alerta");

  await page.getByRole("button", { name: "Editar", exact: true }).press("Enter");
  const edit = page.getByRole("dialog", { name: "Editar producto", exact: true });
  const min = edit.getByRole("spinbutton", { name: "Stock mínimo", exact: true });
  const max = edit.getByRole("spinbutton", { name: "Stock máximo", exact: true });
  const save = edit.getByRole("button", { name: "Guardar", exact: true });
  await min.fill("5");
  await max.fill("3");
  await save.press("Enter");
  await edit.getByText("El stock máximo debe ser igual o mayor que el mínimo.", { exact: true }).waitFor();
  if (!(await max.evaluate(input => input === document.activeElement &&
      input.getAttribute("aria-describedby")?.split(" ").includes(`${input.id}-error`))) ||
      (await min.inputValue()) !== "5") {
    throw new Error("El formulario no enfocó el error o perdió el mínimo indicado");
  }
  const invalidUpdate = await page.request.patch(`${origin + api}/${id}`, {
    data: { ...fields, minStock: 5, maxStock: 3 },
  });
  if (invalidUpdate.status() !== 422 || await lowStockAlert()) {
    throw new Error("La API guardó los niveles rechazados");
  }

  await max.fill("0");
  const updating = waitForWrite("PATCH", `${api}/${id}`);
  await save.press("Enter");
  const updated = await updating;
  if (!updated.ok()) throw new Error("La edición no permitió dejar el máximo sin configurar");
  await edit.waitFor({ state: "hidden" });
  const alert = await lowStockAlert();
  if (!alert || alert.minStock !== 5 || alert.quantity !== 0) {
    throw new Error("El mínimo positivo no generó la alerta esperada");
  }

  const cleared = await page.request.patch(`${origin + api}/${id}`, { data: fields });
  if (!cleared.ok() || await lowStockAlert()) {
    throw new Error("Volver el mínimo a cero no resolvió la alerta");
  }
  return "Máximo opcional, rango, foco y resolución de alertas verificados a 320 px";
}
