/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para probar la creación y edición de proveedores");
  }
  const assert = (condition, message) => {
    if (!condition) throw new Error(message);
  };
  const apiPath = "/api/v1/suppliers";
  const supplierName = `Proveedor validación ${Date.now()}`;
  const waitForSave = (method, path) => page.waitForResponse(response =>
    response.request().method() === method && new URL(response.url()).pathname.replace(/\/$/, "") === path);
  const assertError = async (field, message) => {
    assert(await field.evaluate((control, text) =>
      document.getElementById(control.getAttribute("aria-describedby"))?.textContent === text,
    message), "El error no está asociado a su campo");
  };

  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto(origin + "/dashboard/proveedores");
  await page.getByText(/Estás en una demo temporal/).waitFor();
  await page.getByRole("button", { name: "Nuevo proveedor" }).click();
  const create = page.getByRole("dialog", { name: "Crear proveedor" });
  const name = create.getByLabel("Nombre", { exact: true });
  const ruc = create.getByLabel("RUC", { exact: true });
  const submit = create.getByRole("button", { name: "Crear", exact: true });
  await name.fill("   ");
  await ruc.fill("123");
  const initialAction = await submit.boundingBox();
  await create.getByLabel("Notas", { exact: true }).fill("   ");
  const scrolledAction = await submit.boundingBox();
  assert(initialAction && scrolledAction && Math.abs(initialAction.y - scrolledAction.y) < 1 &&
    scrolledAction.y + scrolledAction.height <= 700, "La acción de guardar debe seguir a la vista al desplazar campos");
  await submit.press("Enter");
  await create.getByText("Ingresa el nombre del proveedor.", { exact: true }).waitFor();
  await assertError(name, "Ingresa el nombre del proveedor.");
  assert(await name.evaluate(control => control === document.activeElement), "El foco no volvió al nombre");
  assert(await ruc.inputValue() === "123", "La hoja perdió un valor por corregir");

  await name.fill(`  ${supplierName}  `);
  await submit.press("Enter");
  await assertError(ruc, "El RUC debe tener 11 dígitos.");
  assert(await ruc.evaluate(control => control === document.activeElement), "El foco no avanzó al RUC");
  await ruc.fill(" 20123456789 ");
  await create.getByLabel("Teléfono", { exact: true }).fill(" 012345678 ");
  await create.getByLabel("Correo electrónico", { exact: true }).fill("ventas@example.invalid");

  const creating = waitForSave("POST", apiPath);
  await submit.press("Enter");
  const created = await creating;
  assert(created.status() === 201, "El API no guardó el proveedor");
  const supplier = await created.json();
  assert(supplier.name === supplierName && supplier.ruc === "20123456789" &&
    supplier.phone === "012345678" && supplier.notes === null, "El API no normalizó los campos guardados");
  await create.waitFor({ state: "hidden" });

  const detailPath = apiPath + "/" + supplier.id;
  const invalidCreate = await page.request.post(origin + apiPath, { data: { name: "   ", isActive: true } });
  const invalidEdit = await page.request.patch(origin + detailPath, { data: { name: "   ", isActive: true } });
  assert(invalidCreate.status() === 422 && invalidEdit.status() === 422, "El API aceptó un nombre de solo espacios");
  const partialEdit = await page.request.patch(origin + detailPath, { data: { name: supplierName, isActive: true } });
  assert(partialEdit.ok() && (await partialEdit.json()).ruc === supplier.ruc, "La edición borró un dato omitido");

  await page.getByRole("button", { name: `Acciones para ${supplierName}`, exact: true }).click();
  await page.getByRole("menuitem", { name: "Editar", exact: true }).click();
  const edit = page.getByRole("dialog", { name: "Editar proveedor" });
  await edit.getByLabel("RUC", { exact: true }).fill("   ");
  await edit.getByRole("switch", { name: "Proveedor activo" }).click();
  const updating = waitForSave("PATCH", detailPath);
  await edit.getByRole("button", { name: "Guardar", exact: true }).press("Enter");
  const updated = await updating;
  assert(updated.ok(), "La edición con RUC vacío falló");
  const saved = await updated.json();
  assert(saved.ruc === null && saved.isActive === false && saved.phone === supplier.phone, "El API no guardó la edición esperada");
  await edit.waitFor({ state: "hidden" });
  return "Validación, foco, acciones visibles y persistencia verificados en el alta y la edición";
}
