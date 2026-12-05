/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar los campos personalizados.");
  }
  const api = origin + "/api/v1";
  async function request(method, path, data) {
    const response = await page.request.fetch(api + path, { method, data });
    if (!response.ok()) throw new Error(`${method} ${path}: ${response.status()} ${await response.text()}`);
    if (response.status() !== 204) return response.json();
  }
  if (!(await request("GET", "/auth/me")).isDemo) throw new Error("La prueba requiere una demo.");
  const marker = Date.now().toString();
  const definitions = "/product-custom-fields";
  const [number, removed] = await Promise.all([
    request("POST", definitions, { name: "Valor numérico " + marker, type: "number", entity: "product" }),
    request("POST", definitions, { name: "Referencia retirada " + marker, type: "text", entity: "product" }),
  ]);
  const details = {
    name: "Producto con campos " + marker, sku: "CAMPOS-" + marker, hasVariants: false, hasLots: false,
    minStock: 0, maxStock: 0, costPriceCents: 100, salePriceCents: 200, isActive: true,
  };
  const created = await request("POST", "/products", { ...details, customFieldValues: { [number.id]: 4 } });
  const product = "/products/" + created.id;
  const url = origin + "/dashboard/inventario/productos/" + created.id;
  const waitForPatch = () => page.waitForResponse((response) =>
    response.url() === api + product && response.request().method() === "PATCH");
  const dialog = page.getByRole("dialog", { name: "Editar producto", exact: true });
  const value = dialog.getByRole("textbox", { name: number.name, exact: true });
  const description = dialog.getByPlaceholder("Descripción", { exact: true });
  const save = dialog.getByRole("button", { name: "Guardar", exact: true });
  const edit = async () => {
    await page.goto(url);
    await page.getByRole("button", { name: "Editar", exact: true }).press("Enter");
    await value.waitFor();
  };

  await page.setViewportSize({ width: 320, height: 720 });
  await request("PATCH", product, { ...details, customFieldValues: { [number.id.toUpperCase()]: 8 } });
  await edit();
  if (await value.inputValue() !== "8") throw new Error("La API ignoró el UUID equivalente.");
  await request("PATCH", product, { ...details, customFieldValues: { [number.id]: 21 } });
  await description.fill("Se editó solo la descripción");
  const unrelated = waitForPatch();
  await save.press("Enter");
  const saved = await unrelated;
  if (!saved.ok() || saved.request().postDataJSON().customFieldValues !== undefined) {
    throw new Error("El formulario reenvió el valor anterior al guardar otro campo.");
  }
  await dialog.waitFor({ state: "hidden" });
  await edit();
  if (await value.inputValue() !== "21") throw new Error("Se sobrescribió el campo actualizado desde otra sesión.");

  await value.fill("22");
  await description.fill("Descripción conservada tras el conflicto");
  await dialog.getByRole("textbox", { name: removed.name, exact: true }).fill("Valor pendiente");
  await request("DELETE", definitions + "/" + removed.id);
  const conflict = waitForPatch();
  await save.press("Enter");
  const rejected = await conflict;
  if (rejected.status() !== 409 || (await rejected.json()).code !== "CUSTOM_FIELD_DEFINITIONS_CHANGED") {
    throw new Error("La API no identificó la definición retirada.");
  }
  const discard = dialog.getByRole("button", { name: "Quitar valores de campos retirados", exact: true });
  await discard.waitFor();
  await page.waitForFunction(() => [...document.querySelectorAll('button[type="submit"]')]
    .some((button) => button.textContent?.trim() === "Guardar" && !button.disabled));
  if (await dialog.getByRole("alert").count() !== 1) {
    throw new Error("La hoja debe mostrar un solo aviso para la definición retirada.");
  }
  if (await value.inputValue() !== "22" || await description.inputValue() !== "Descripción conservada tras el conflicto") {
    throw new Error("El conflicto perdió otros valores del borrador.");
  }
  await discard.press("Enter");
  await page.waitForFunction(() => document.activeElement?.textContent?.trim() === "Guardar");
  const correcting = waitForPatch();
  await save.press("Enter");
  const corrected = await correcting;
  const payload = corrected.request().postDataJSON();
  if (!corrected.ok() || JSON.stringify(payload.customFieldValues) !== JSON.stringify({ [number.id]: 22 })) {
    throw new Error("La corrección no guardó únicamente los campos disponibles que se habían editado.");
  }
  await dialog.waitFor({ state: "hidden" });
  await page.goto(url);
  await page.getByRole("main").getByText("Descripción conservada tras el conflicto", { exact: true }).waitFor();
  return "UUID equivalente, edición simultánea y recuperación de campos verificados.";
}
