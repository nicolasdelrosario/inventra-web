/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const { hostname, origin } = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(hostname)) throw new Error("Abre una demo local.");
  const api = origin + "/api/v1";
  async function request(method, resource, data) {
    const response = await page.request.fetch(api + resource, { method, data });
    if (!response.ok()) throw new Error(method + " " + resource + " devolvió " + response.status());
    return response.json();
  }
  if (!(await request("GET", "/auth/me")).isDemo) throw new Error("La prueba requiere una demo.");
  const marker = Date.now();
  const [assigned, added] = await Promise.all(["Asignada", "Recuperada"].map((label) =>
    request("POST", "/tags", { name: label + " " + marker, color: "blue", isActive: true })));
  const product = await request("POST", "/products", {
    name: "Producto " + marker, sku: "TAG-RETRY-" + marker, tagIds: [assigned.id],
    hasVariants: false, hasLots: false, minStock: 0, maxStock: 0,
    costPriceCents: 100, salePriceCents: 200, isActive: true,
  });
  const category = await request("POST", "/categories", {
    name: "Categoría " + marker, isActive: true, tagIds: [assigned.id],
  });
  await page.setViewportSize({ width: 320, height: 800 });

  for (const editingProduct of [true, false]) {
    const settleFailure = Promise.withResolvers();
    const settleRetry = Promise.withResolvers();
    let recovering = false;
    const handled = [];
    const respond = async (route) => {
      if (recovering) {
        await settleRetry.promise;
        return route.continue();
      }
      await settleFailure.promise;
      return route.fulfill({ status: 503, json: { message: "Consulta no disponible" } });
    };
    const intercept = (route) => {
      const response = respond(route);
      handled.push(response);
      return response;
    };
    const tagsUrl = api + "/tags";
    await page.route(tagsUrl, intercept);
    try {
      if (editingProduct) {
        await page.goto(origin + "/dashboard/inventario/productos/" + product.id);
        await page.getByRole("button", { name: "Editar", exact: true }).press("Enter");
      } else {
        await page.goto(origin + "/dashboard/inventario/categorias?name=" + encodeURIComponent(category.name));
        await page.getByRole("button", { name: "Acciones para " + category.name, exact: true }).press("Enter");
        await page.getByRole("menuitem", { name: "Editar", exact: true }).press("Enter");
      }
      const sheet = page.getByRole("dialog", { name: editingProduct ? "Editar producto" : "Editar categoría", exact: true });
      const open = sheet.getByRole("button", { name: "Agregar etiquetas", exact: true });
      const search = page.getByRole("combobox", { name: "Buscar etiqueta", exact: true });
      const loading = page.getByRole("status").filter({ hasText: "Cargando etiquetas…" });
      const retry = page.getByRole("button", { name: "Reintentar", exact: true });
      await open.press("Enter");
      await search.fill(added.name);
      await loading.waitFor({ timeout: 4000 });
      settleFailure.resolve();
      await page.getByRole("alert").filter({ hasText: "No se pudieron cargar las etiquetas." }).waitFor({ timeout: 15000 });
      if (await search.inputValue() !== added.name ||
        await page.getByText("No hay coincidencias.", { exact: true }).count()) {
        throw new Error("La búsqueda se perdió o apareció un estado vacío durante el fallo.");
      }
      await search.press("Tab");
      if (!await retry.evaluate((button) => button === document.activeElement)) {
        throw new Error("Tab no llevó el foco a Reintentar.");
      }
      recovering = true;
      await page.keyboard.press("Enter");
      await loading.waitFor();
      if (!await search.evaluate((input) => input === document.activeElement) || await search.inputValue() !== added.name) {
        throw new Error("El reintento perdió el foco o el texto de búsqueda.");
      }
      settleRetry.resolve();
      await page.getByRole("option", { name: added.name, exact: true }).waitFor();
      await page.keyboard.press("Enter");
      await page.keyboard.press("Escape");
      await sheet.getByRole("button", { name: "Quitar etiqueta " + assigned.name, exact: true }).waitFor();
      await sheet.getByRole("button", { name: "Quitar etiqueta " + added.name, exact: true }).waitFor();
      const url = api + (editingProduct ? "/products/" + product.id : "/categories/" + category.id);
      const saving = page.waitForResponse((response) => response.url() === url && response.request().method() === "PATCH");
      await sheet.getByRole("button", { name: "Guardar", exact: true }).press("Enter");
      const result = await saving;
      if (!result.ok() || JSON.stringify(result.request().postDataJSON().tagIds) !== JSON.stringify([assigned.id, added.id])) {
        throw new Error("El guardado perdió una etiqueta asignada.");
      }
      await sheet.waitFor({ state: "hidden" });
    } finally {
      settleFailure.resolve();
      settleRetry.resolve();
      await Promise.allSettled(handled);
      await page.unroute(tagsUrl, intercept);
    }
  }
  return "Búsqueda, reintento por teclado y etiquetas guardadas en ambas hojas a 320 px.";
}
