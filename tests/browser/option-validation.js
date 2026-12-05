/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const { hostname, origin } = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(hostname)) throw new Error("Abre una demo local de Inventra.");
  const api = `${origin}/api/v1`;
  async function read(response) {
    if (!response.ok()) throw new Error(`HTTP ${response.status()} de ${response.url()}: ${await response.text()}`);
    return response.json();
  }
  if (!(await read(await page.request.get(`${api}/auth/me`))).isDemo) throw new Error("La prueba requiere una demo.");
  const sku = `OPT-VAL-${crypto.randomUUID()}`;
  const product = await read(await page.request.post(`${api}/products`, { data: {
    name: "Producto con opciones verificadas", sku, hasVariants: true, hasLots: false, minStock: 0, maxStock: 0,
    costPriceCents: 250, salePriceCents: 550, isActive: true,
  } }));
  const optionsUrl = `${api}/product-options/${product.id}`;
  for (const option of [
    { name: "  ", values: ["M"] }, { name: "Talla", values: ["   "] }, { name: "Talla", values: ["M", " M "] },
  ]) {
    if ((await page.request.post(optionsUrl, { data: option })).status() !== 422) {
      throw new Error("La API aceptó una opción vacía o un valor duplicado.");
    }
  }
  if ((await read(await page.request.get(optionsUrl))).length) throw new Error("Se guardó una opción inválida.");
  const color = await read(await page.request.post(optionsUrl, { data: { name: "Color", values: ["Azul"] } }));
  const update = await page.request.patch(`${api}/product-options/${color.id}`, { data: { name: "Color inválido", values: ["Azul", ""] } });
  if (update.ok()) throw new Error("La edición agregó un valor vacío nuevo.");
  if ((await read(await page.request.get(optionsUrl)))[0].name !== "Color") throw new Error("La edición inválida cambió el nombre.");

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(`${origin}/dashboard/inventario/productos/${product.id}#opciones`);
  await page.getByRole("button", { name: "Agregar opción", exact: true }).press("Enter");
  const create = page.getByRole("dialog", { name: "Nueva opción", exact: true });
  const name = create.getByRole("textbox", { name: "Nombre de la opción", exact: true });
  const save = create.getByRole("button", { name: "Crear", exact: true });
  await name.fill("   ");
  await create.getByRole("textbox", { name: "Nuevo valor", exact: true }).fill("  Brillante ");
  await save.press("Enter");
  await create.getByRole("alert").filter({ hasText: "Escribe el nombre de la opción" }).waitFor();
  await page.waitForFunction(() => document.activeElement?.getAttribute("aria-invalid") === "true");

  const saving = () => page.waitForResponse((response) => response.url() === optionsUrl && response.request().method() === "POST");
  await name.fill(" Color ");
  const conflicting = saving();
  await save.press("Enter");
  if ((await conflicting).status() !== 409) throw new Error("La hoja no recibió el conflicto de nombre.");
  await create.getByRole("alert").filter({ hasText: "Ya existe una opción con ese nombre" }).waitFor();
  await create.getByRole("button", { name: "Quitar Brillante", exact: true }).waitFor();
  await name.fill("Acabado");
  const correcting = saving();
  await save.press("Enter");
  const finish = await read(await correcting);
  if (finish.name !== "Acabado" || finish.values[0]?.value !== "Brillante") throw new Error("La corrección perdió los datos del borrador.");
  await create.waitFor({ state: "hidden" });
  await page.getByRole("table", { name: "Opciones del producto", exact: true }).getByRole("cell", { name: "Acabado", exact: true }).waitFor();
  await page.getByRole("button", { name: "Generar variantes", exact: true }).press("Enter");
  const generator = page.getByRole("dialog", { name: "Generar variantes", exact: true });
  await generator.getByRole("textbox", { name: "SKU para Azul / Brillante", exact: true }).waitFor();
  const generating = page.waitForResponse((response) => response.url() === `${api}/product-variants/${product.id}/generate` && response.request().method() === "POST");
  await generator.getByRole("button", { name: "Generar", exact: true }).press("Enter");
  const [generated] = await read(await generating);
  if (generated.sku !== `${sku}-AZUL-BRILLANTE`) throw new Error("Los valores válidos no generaron la variante esperada.");
  return "Opciones inválidas, nombre duplicado y generación válida verificados a 320 px.";
}
