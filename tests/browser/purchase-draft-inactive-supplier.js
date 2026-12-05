/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local.");
  }
  const api = origin + "/api/v1";
  async function request(method, path, data) {
    const response = await page.request.fetch(api + path, { method, data });
    if (!response.ok()) throw new Error(method + " " + path + " devolvió " + response.status());
    return response.json();
  }
  if (!(await request("GET", "/auth/me")).isDemo) throw new Error("La prueba requiere una demo.");
  const seed = (await request("GET", "/purchase-orders")).find(({ status }) => status === "draft");
  const { warehouseId, items: [{ productId, variantId }] } = await request("GET", "/purchase-orders/" + seed.id);
  const marker = Date.now();
  const [assigned, replacement] = await Promise.all(["Asignado", "Reemplazo"].map((name) =>
    request("POST", "/suppliers", { name: name + " " + marker, isActive: true })));
  const order = await request("POST", "/purchase-orders", {
    supplierId: assigned.id, warehouseId, notes: "Referencia de compra",
    items: [{ productId, variantId, orderedQuantity: 2, unitCostCents: 800 }],
  });
  await request("PATCH", "/suppliers/" + assigned.id, { name: assigned.name, isActive: false });

  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(origin + "/dashboard/operaciones/ordenes/" + order.id);
  const supplier = page.getByRole("combobox", { name: "Proveedor", exact: true });
  const save = page.getByRole("button", { name: "Guardar borrador", exact: true });
  const discard = page.getByRole("button", { name: "Descartar cambios", exact: true });
  const checkInactive = async () => {
    const selected = await supplier.locator("option:checked").evaluate((option) => ({
      label: option.textContent.trim(), disabled: option.disabled,
    }));
    if (selected.label !== assigned.name + " · Inactivo" || !selected.disabled ||
      await supplier.getAttribute("aria-invalid") !== "true" || !await save.isDisabled()) {
      throw new Error("El selector perdió la referencia inactiva o permitió guardar.");
    }
    const hintId = await supplier.getAttribute("aria-describedby");
    if (!hintId || !(await page.locator("[id=" + JSON.stringify(hintId) + "]").textContent()).includes("proveedor activo")) {
      throw new Error("El selector perdió la indicación de cómo corregir el campo.");
    }
  };
  await checkInactive();
  await supplier.selectOption(replacement.id);
  await save.and(page.locator(":enabled")).waitFor();
  await discard.click();
  await checkInactive();
  await page.getByRole("heading", { name: "Editar borrador", exact: true })
    .and(page.locator(":focus")).waitFor();

  await supplier.selectOption(replacement.id);
  const saved = page.waitForResponse((response) =>
    response.url() === api + "/purchase-orders/" + order.id && response.request().method() === "PATCH");
  await save.press("Enter");
  if (!(await saved).ok()) throw new Error("No se guardó el proveedor de reemplazo.");
  await discard.waitFor({ state: "detached" });
  const current = await request("GET", "/purchase-orders/" + order.id);
  if (current.supplierId !== replacement.id || current.notes !== "Referencia de compra" ||
    current.items[0].orderedQuantity !== 2 || current.items[0].unitCostCents !== 800) {
    throw new Error("La orden guardada perdió el reemplazo o cambió otros datos.");
  }
  if (!(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))) {
    throw new Error("El detalle desborda en móvil.");
  }
  return "Identificación accesible, descarte y sustitución del proveedor comprobados a 320 px.";
}
