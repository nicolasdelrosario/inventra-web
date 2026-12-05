/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para probar la recuperación del catálogo.");
  }
  const api = origin + "/api/v1";
  if (!(await (await page.request.get(api + "/auth/me")).json()).isDemo) {
    throw new Error("La prueba requiere una demo.");
  }
  const sku = "DEMO-BOT-750";
  const products = await (await page.request.get(api + "/products/options?q=" + sku)).json();
  const product = products.find((entry) => entry.sku === sku);
  if (!product) throw new Error("La demo requiere la botella reutilizable.");
  function failureBeforeRetry(matches) {
    const gate = Promise.withResolvers();
    let failures = true;
    const handle = async (route) => {
      if (failures) return route.fulfill({ status: 503 });
      await gate.promise;
      await route.continue().catch(() => undefined);
    };
    return { matches, handle, allowRetry: () => { failures = false; }, release: gate.resolve };
  }
  const searchRequest = failureBeforeRetry((url) => url.origin === origin &&
    url.pathname === "/api/v1/products/options" && url.searchParams.get("q") === sku);
  const selectedRequest = failureBeforeRetry((url) => url.origin === origin &&
    url.pathname === "/api/v1/products/options" && url.searchParams.get("id") === product.id);
  const variantsRequest = failureBeforeRetry((url) => url.origin === origin &&
    url.pathname === "/api/v1/product-variants/" + product.id);
  const lookups = [searchRequest, selectedRequest, variantsRequest];
  for (const { matches, handle } of lookups) await page.route(matches, handle);

  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto(origin + "/dashboard/operaciones/movimientos");
  await page.getByRole("button", { name: "Nuevo movimiento", exact: true }).press("Enter");
  const sheet = page.getByRole("dialog", { name: "Registrar movimiento", exact: true });
  const productPicker = sheet.getByRole("button", { name: "Producto", exact: true });
  const variantPicker = sheet.getByRole("button", { name: "Variante", exact: true });
  const quantity = sheet.getByRole("spinbutton", { name: "Cantidad", exact: true });
  const retry = (alert) => alert.getByRole("button", { name: "Reintentar", exact: true });
  async function checkSearch(lookup, kind, term, pending) {
    const input = page.getByRole("combobox", { name: "Buscar " + kind, exact: true });
    await input.fill(term);
    const error = page.getByRole("alert").filter({ hasText: "No se pudieron buscar " + kind + "s." });
    await error.waitFor();
    lookup.allowRetry();
    await retry(error).press("Enter");
    await page.getByRole("status").filter({ hasText: pending }).waitFor();
    if (await input.inputValue() !== term || !await input.evaluate((field) => document.activeElement === field)) {
      throw new Error("El reintento perdió el término o el foco de " + kind + ".");
    }
    lookup.release();
  }

  try {
    await quantity.fill("4");
    await productPicker.press("Enter");
    await checkSearch(searchRequest, "producto", sku, "Buscando productos…");
    await page.getByRole("option", { name: /Botella reutilizable/ }).press("Enter");

    const verificationError = sheet.getByRole("alert").filter({ hasText: "No se pudo verificar el producto elegido." });
    await verificationError.waitFor();
    selectedRequest.allowRetry();
    await retry(verificationError).press("Enter");
    await sheet.getByRole("status").filter({ hasText: "Verificando producto…" }).waitFor();
    if (!await productPicker.evaluate((button) => document.activeElement === button)) {
      throw new Error("El reintento de verificación perdió el foco del producto.");
    }
    selectedRequest.release();
    await verificationError.waitFor({ state: "hidden" });

    await sheet.getByRole("alert").filter({ hasText: "No se pudieron cargar las variantes." }).waitFor();
    await variantPicker.press("Enter");
    await checkSearch(variantsRequest, "variante", "Azul", "Buscando variantes…");
    await page.getByRole("option", { name: /Azul/ }).press("Enter");
    if (await quantity.inputValue() !== "4" ||
      !(await productPicker.textContent()).includes("Botella reutilizable") ||
      !(await variantPicker.textContent()).includes("Azul")) {
      throw new Error("La recuperación cambió los datos de la partida.");
    }
  } finally {
    for (const { matches, handle, release } of lookups) {
      release();
      await page.unroute(matches, handle);
    }
  }
  return "Búsqueda, verificación y variantes recuperadas con foco y borrador conservados.";
}
