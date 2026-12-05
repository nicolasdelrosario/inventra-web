/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar los términos de un proveedor de producto");
  }
  const assert = (condition, message) => {
    if (!condition) throw new Error(message);
  };
  const name = `Proveedor de prueba ${Date.now()}`;
  const path = "/api/v1/product-suppliers/";
  const waitForWrite = (method, id) => page.waitForResponse(response =>
    response.request().method() === method && new URL(response.url()).pathname === path + id);

  await page.setViewportSize({ width: 320, height: 750 });
  await page.goto(origin + "/dashboard/inventario/productos");
  await page.getByText(/Estás en una demo temporal/).waitFor();
  const newSupplier = await page.request.post(origin + "/api/v1/suppliers", { data: { name, isActive: true } });
  assert(newSupplier.status() === 201, "No se pudo preparar un proveedor de demo");
  const { id: supplierId } = await newSupplier.json();

  await page.getByRole("button", { name: "Acciones para Botella reutilizable, DEMO-BOT-750", exact: true }).press("Enter");
  await page.getByRole("menuitem", { name: "Ver detalles", exact: true }).press("Enter");
  await page.getByRole("heading", { name: "Botella reutilizable", exact: true }).waitFor();
  const productId = new URL(page.url()).pathname.split("/").at(-1);
  await page.getByRole("button", { name: "Agregar proveedor", exact: true }).press("Enter");
  const create = page.getByRole("dialog", { name: "Agregar proveedor", exact: true });
  const createPrice = create.getByLabel("Último precio (S/)", { exact: true });
  const createDays = create.getByLabel("Tiempo de entrega (días)", { exact: true });
  const add = create.getByRole("button", { name: "Agregar", exact: true });
  await create.getByRole("combobox", { name: "Proveedor", exact: true }).press("Enter");
  await page.getByRole("option", { name, exact: true }).click();
  await createPrice.fill("12,345");
  await add.press("Enter");
  await create.getByText("Ingresa un precio en soles con hasta dos decimales.").waitFor();
  assert(await createPrice.evaluate(field => field === document.activeElement &&
    document.getElementById(field.getAttribute("aria-describedby"))?.textContent.includes("dos decimales")),
    "La hoja no enfoca ni describe el campo que hay que corregir");

  await createPrice.fill("12,45");
  await createDays.fill("0");
  const creating = waitForWrite("POST", productId);
  await add.press("Enter");
  const createResponse = await creating;
  assert(createResponse.status() === 201, "El alta rechazó un precio válido en soles");
  const relation = await createResponse.json();
  assert(relation.lastPriceCents === 1245 && relation.leadTimeDays === 0, "El alta no conservó el precio exacto y el plazo de cero días");
  await create.waitFor({ state: "hidden" });

  const api = origin + path + relation.id;
  const invalid = await page.request.patch(api, { data: { supplierId, lastPriceCents: 1.25, leadTimeDays: 2_147_483_648 } });
  assert(invalid.status() === 422, "El API aceptó una fracción de céntimo o un plazo fuera de rango");
  const omitted = await page.request.patch(api, { data: { supplierId } });
  assert(omitted.ok() && (await omitted.json()).lastPriceCents === 1245, "El API perdió un precio omitido en la edición");

  const edit = page.getByRole("dialog", { name: "Editar proveedor", exact: true });
  const editPrice = edit.getByLabel("Último precio (S/)", { exact: true });
  const openEdit = async () => {
    await page.getByRole("button", { name: `Acciones para ${name}`, exact: true }).press("Enter");
    await page.getByRole("menuitem", { name: "Editar", exact: true }).press("Enter");
    await edit.waitFor();
  };
  const save = async () => {
    const updating = waitForWrite("PATCH", relation.id);
    await edit.getByRole("button", { name: "Guardar", exact: true }).press("Enter");
    const response = await updating;
    assert(response.ok(), "No se guardaron los términos del proveedor");
    const data = await response.json();
    await edit.waitFor({ state: "hidden" });
    return data;
  };

  await openEdit();
  assert(await editPrice.inputValue() === "12.45", "La edición no recuperó el precio en soles");
  await editPrice.fill("");
  assert((await save()).lastPriceCents === null, "Vaciar el precio no borró su valor");

  await openEdit();
  assert(await editPrice.inputValue() === "", "La edición convirtió a cero un precio ausente");
  await edit.getByLabel("Tiempo de entrega (días)", { exact: true }).fill("2");
  const absent = await save();
  assert(absent.lastPriceCents === null && absent.leadTimeDays === 2, "Cambiar el plazo creó un precio");

  await openEdit();
  await editPrice.fill("0");
  assert((await save()).lastPriceCents === 0, "No se registró el precio de cero soles");
  await page.getByRole("row").filter({ hasText: name }).getByText(/^S\/\s*0\.00$/).waitFor();
  return "Precio exacto, ausencia, cero, validación y foco verificados";
}
