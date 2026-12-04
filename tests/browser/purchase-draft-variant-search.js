/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const address = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(address.hostname) || !address.pathname.endsWith("/ordenes/nueva")) {
    throw new Error("Abre el formulario local de una nueva orden de compra");
  }

  const variant = {
    id: "679efd75-764f-4f46-a389-be9425537d70", productId: "4c9cf403-606e-4d59-9de3-d824e070e691",
    productName: "Empaque de prueba", name: "Mediano", sku: "COMPRA_123%", costPriceCents: 1234,
  };
  const matchesOptions = (url) => url.origin === address.origin && url.pathname === "/api/v1/purchase-orders/variant-options";
  const requests = [];
  let recovered = false;
  await page.route(matchesOptions, (route) => {
    const term = new URL(route.request().url()).searchParams.get("q");
    requests.push(term);
    if (term === variant.sku && !recovered) return route.fulfill({ status: 503, json: { message: "Consulta no disponible" } });
    return route.fulfill({ json: !term || term === variant.sku ? [variant] : [] });
  });

  try {
    await page.reload();
    const picker = page.getByRole("button", { name: "Variante", exact: true });
    const quantity = page.getByRole("spinbutton", { name: "Cantidad", exact: true });
    const cost = page.getByRole("textbox", { name: "Costo unitario (S/)", exact: true });
    await quantity.fill("4");
    if (requests.length) throw new Error("El formulario consultó variantes antes de abrir el selector");
    await picker.press("Enter");
    const query = page.getByRole("combobox", { name: "Buscar variante", exact: true });
    const option = page.getByRole("option", { name: /Empaque de prueba.*Mediano.*COMPRA_123%/ });
    await query.fill("sin coincidencias");
    await page.getByText("No se encontraron variantes.", { exact: true }).waitFor();
    await query.fill(variant.sku);
    await page.getByRole("alert").filter({ hasText: "No se pudieron buscar variantes" }).waitFor({ timeout: 15000 });
    recovered = true;
    await page.getByRole("button", { name: "Reintentar", exact: true }).click();
    await option.waitFor();
    await query.press("Enter");
    await picker.getByText(/COMPRA_123%/).waitFor();
    if (await cost.inputValue() !== "12.34" || await quantity.inputValue() !== "4") {
      throw new Error("La selección no copió el costo en soles o cambió la cantidad");
    }
    await cost.fill("9.90");
    await picker.press("Enter");
    await query.fill(variant.sku);
    await option.waitFor();
    await query.press("Enter");
    if (await cost.inputValue() !== "9.90" || await quantity.inputValue() !== "4") {
      throw new Error("Volver a elegir la misma variante cambió el borrador");
    }
  } finally {
    await page.unroute(matchesOptions);
  }
  return "Búsqueda al abrir, reintento, selección con teclado y costo manual verificados";
}
