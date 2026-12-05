/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar la disponibilidad de proveedores.");
  }
  const api = origin + "/api/v1";
  async function request(method, path, data) {
    const response = await page.request.fetch(api + path, { method, data });
    if (!response.ok()) throw new Error(`${method} ${path}: ${response.status()} ${await response.text()}`);
    return response.json();
  }
  if (!(await request("GET", "/auth/me")).isDemo) throw new Error("La prueba requiere una demo.");

  const marker = Date.now().toString();
  const [historical, stale, available] = await Promise.all(["Histórico", "Por desactivar", "Disponible"].map((label) =>
    request("POST", "/suppliers", { name: label + " " + marker, isActive: true })));
  const product = await request("POST", "/products", {
    name: "Producto con proveedores " + marker, sku: "PROV-" + marker, hasVariants: false, hasLots: false,
    minStock: 0, maxStock: 0, costPriceCents: 100, salePriceCents: 200, isActive: true,
  });
  const newLink = "/product-suppliers/" + product.id;
  const started = await request("POST", newLink, { supplierId: historical.id, lastPriceCents: 100 });
  const editLink = "/product-suppliers/" + started.id;
  const waitFor = (method, path) => page.waitForResponse((response) =>
    response.url() === api + path && response.request().method() === method);
  const action = (supplier) => page.getByRole("button", { name: "Acciones para " + supplier.name, exact: true });
  const edit = page.getByRole("dialog", { name: "Editar proveedor", exact: true });
  const menuEdit = () => page.locator('[role="menu"][data-state="open"]')
    .getByRole("menuitem", { name: "Editar", exact: true });

  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(origin + "/dashboard/proveedores?perPage=100");
  await action(historical).press("Enter");
  await menuEdit().press("Enter");
  await edit.getByText(historical.name, { exact: true }).waitFor();
  await edit.getByRole("textbox", { name: "Nombre", exact: true }).fill("Borrador descartado");
  await edit.getByRole("button", { name: "Cancelar", exact: true }).press("Enter");
  await page.waitForFunction((name) =>
    document.activeElement?.getAttribute("aria-label") === "Acciones para " + name, historical.name);
  await action(stale).click();
  await menuEdit().click();
  if (await edit.getByRole("textbox", { name: "Nombre", exact: true }).inputValue() !== stale.name) {
    throw new Error("El borrador descartado apareció en otra fila.");
  }
  await edit.getByRole("button", { name: "Cancelar", exact: true }).press("Enter");
  await action(historical).click();
  await menuEdit().click();
  const inactive = waitFor("PATCH", "/suppliers/" + historical.id);
  await edit.getByRole("switch", { name: "Proveedor activo", exact: true }).click();
  await edit.getByRole("button", { name: "Guardar", exact: true }).press("Enter");
  if ((await (await inactive).json()).isActive !== false) throw new Error("El proveedor sigue activo.");
  await edit.waitFor({ state: "hidden" });

  await page.goto(origin + "/dashboard/inventario/productos/" + product.id);
  const row = page.getByRole("row").filter({ has: page.getByRole("link", { name: historical.name, exact: true }) });
  await row.getByText("Inactivo", { exact: true }).waitFor();
  await row.getByRole("button", { name: "Acciones para " + historical.name, exact: true }).press("Enter");
  await menuEdit().press("Enter");
  await edit.getByText(historical.name + " · Inactivo", { exact: true }).waitFor();
  await edit.getByRole("textbox", { name: "Último precio (S/)", exact: true }).fill("12,50");
  const edited = waitFor("PATCH", editLink);
  await edit.getByRole("button", { name: "Guardar", exact: true }).press("Enter");
  const saved = await edited;
  const terms = await saved.json();
  if (!saved.ok() || saved.request().postDataJSON().supplierId ||
    terms.supplierId !== historical.id || terms.lastPriceCents !== 1250) {
    throw new Error("La edición de condiciones perdió o reenvió el proveedor histórico.");
  }
  await edit.waitFor({ state: "hidden" });

  await page.getByRole("button", { name: "Agregar proveedor", exact: true }).click();
  const create = page.getByRole("dialog", { name: "Agregar proveedor", exact: true });
  const picker = create.getByRole("combobox", { name: "Proveedor", exact: true });
  const price = create.getByRole("textbox", { name: "Último precio (S/)", exact: true });
  const submit = create.getByRole("button", { name: "Agregar", exact: true });
  const option = (supplier) => page.getByRole("option", { name: supplier.name, exact: true });
  await picker.click();
  await option(stale).click();
  await price.fill("18,25");
  await request("PATCH", "/suppliers/" + stale.id, { name: stale.name, isActive: false });
  const rejected = waitFor("POST", newLink);
  const refreshed = waitFor("GET", newLink + "/options");
  await submit.press("Enter");
  if ((await rejected).status() !== 409) throw new Error("El servidor aceptó un proveedor desactivado.");
  await create.getByRole("alert").filter({ hasText: "El proveedor ya no está activo" }).waitFor();
  if (!(await refreshed).ok()) throw new Error("No se descargaron las opciones actualizadas.");
  await create.getByText("Cargando proveedores disponibles…", { exact: true }).waitFor({ state: "hidden" });
  if (await price.inputValue() !== "18,25") throw new Error("La hoja descartó el precio.");
  await picker.click();
  if (await option(stale).count()) throw new Error("La hoja mantuvo al proveedor desactivado entre sus opciones.");
  await option(available).click();
  const creating = waitFor("POST", newLink);
  await submit.press("Enter");
  const created = await creating;
  const current = await created.json();
  if (!created.ok() || current.supplierId !== available.id || current.lastPriceCents !== 1825) {
    throw new Error("No se guardaron las condiciones con el proveedor alternativo.");
  }
  const reassignment = await page.request.patch(api + editLink, { data: { supplierId: stale.id } });
  if (reassignment.status() !== 409) throw new Error("La reasignación aceptó un proveedor desactivado.");
  await create.waitFor({ state: "hidden" });
  await row.getByText(/^S\/\s*12\.50$/).waitFor();
  return "Borradores por fila, proveedor histórico y recuperación de la selección comprobados.";
}
