/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar los vínculos entre productos y proveedores");
  }
  const assert = (condition, message) => {
    if (!condition) throw new Error(message);
  };

  await page.setViewportSize({ width: 320, height: 750 });
  await page.goto(origin + "/dashboard/inventario/productos");
  await page.getByText(/Estás en una demo temporal/).waitFor();
  await page.getByRole("button", { name: "Acciones para Botella reutilizable, DEMO-BOT-750", exact: true }).press("Enter");
  await page.getByRole("menuitem", { name: "Ver detalles", exact: true }).press("Enter");
  await page.getByRole("heading", { name: "Botella reutilizable", exact: true }).waitFor();
  const productId = new URL(page.url()).pathname.split("/").at(-1);
  const writeUrl = `${origin}/api/v1/product-suppliers/${productId}`;
  const optionsUrl = writeUrl + "/options";
  const stamp = Date.now();
  const [linked, concurrent, other] = await Promise.all(["Vinculado", "Concurrente", "Alternativo"].map(async label => {
    const response = await page.request.post(origin + "/api/v1/suppliers", { data: { name: `${label} ${stamp}`, isActive: true } });
    assert(response.status() === 201, "No se pudo preparar un proveedor de demo");
    return response.json();
  }));
  const link = (supplierId, lastPriceCents) => page.request.post(writeUrl, { data: { supplierId, lastPriceCents } });
  assert((await link(linked.id, 100)).status() === 201, "No se pudo preparar un vínculo existente");
  const waitForWrite = () => page.waitForResponse(response =>
    response.request().method() === "POST" && response.url() === writeUrl);

  let completeFailure;
  const hold = new Promise(resolve => { completeFailure = resolve; });
  await page.route(optionsUrl, async route => {
    await hold;
    await route.fulfill({ status: 503 });
  }, { times: 1 });
  const open = page.getByRole("button", { name: "Agregar proveedor", exact: true });
  const sheet = page.getByRole("dialog", { name: "Agregar proveedor", exact: true });
  const picker = sheet.getByRole("combobox", { name: "Proveedor", exact: true });
  const submit = sheet.getByRole("button", { name: "Agregar", exact: true });
  try {
    await open.press("Enter");
    await sheet.getByText("Cargando proveedores disponibles…", { exact: true }).waitFor();
    assert(await submit.isDisabled(), "La hoja permitió guardar antes de recibir opciones");
  } finally {
    completeFailure();
  }
  await sheet.getByText("No se pudieron cargar los proveedores disponibles.", { exact: true }).waitFor();
  const loaded = page.waitForResponse(response => response.request().method() === "GET" && response.url() === optionsUrl);
  await sheet.getByRole("button", { name: "Reintentar", exact: true }).press("Enter");
  assert((await loaded).ok(), "El reintento no recuperó las opciones");

  await picker.click();
  const supplierOption = name => page.getByRole("option", { name, exact: true });
  await supplierOption(concurrent.name).waitFor();
  assert(await supplierOption(linked.name).count() === 0, "La lista ofrece un proveedor que ya está vinculado");
  await supplierOption(concurrent.name).click();
  const price = sheet.getByLabel("Último precio (S/)", { exact: true });
  await price.fill("12,45");
  assert((await link(concurrent.id, 99)).status() === 201, "No se pudo preparar la escritura concurrente");

  const failedWrite = waitForWrite();
  const refreshed = page.waitForResponse(response => response.request().method() === "GET" && response.url() === optionsUrl);
  await submit.press("Enter");
  assert((await failedWrite).status() === 409, "La escritura duplicada no devolvió un conflicto");
  await sheet.getByText("Este proveedor ya está vinculado al producto.", { exact: true }).waitFor();
  assert((await refreshed).ok(), "La hoja no actualizó las opciones después del conflicto");
  assert(await price.inputValue() === "12,45", "La hoja perdió el precio que se había ingresado");
  await picker.click();
  await supplierOption(other.name).waitFor();
  assert(await supplierOption(concurrent.name).count() === 0, "La opción concurrente sigue disponible");
  await supplierOption(other.name).click();
  await sheet.getByText("Este proveedor ya está vinculado al producto.", { exact: true }).waitFor({ state: "hidden" });
  const saved = waitForWrite();
  await submit.press("Enter");
  const response = await saved;
  assert(response.status() === 201, "No se pudo vincular el proveedor alternativo");
  const result = await response.json();
  assert(result.lastPriceCents === 1245, "El segundo intento cambió el precio ingresado");
  await sheet.waitFor({ state: "hidden" });

  const update = await page.request.patch(`${origin}/api/v1/product-suppliers/${result.id}`, { data: { supplierId: concurrent.id } });
  assert(update.status() === 409, "La edición aceptó un proveedor que ya estaba vinculado");
  await page.route(optionsUrl, route => route.fulfill({ json: [] }), { times: 1 });
  await open.press("Enter");
  await sheet.getByText("No hay proveedores activos disponibles para vincular.", { exact: true }).waitFor();
  assert(await picker.isDisabled() && await submit.isDisabled(), "El selector o el guardado quedaron activos sin opciones");
  return "Opciones, reintento, conflicto HTTP y conservación del formulario verificados";
}
