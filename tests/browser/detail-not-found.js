/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar los enlaces del dashboard");
  }
  async function read(path) {
    const response = await page.request.get(origin + "/api/v1/" + path);
    if (!response.ok()) throw new Error(`No se pudo consultar ${path} (${response.status()})`);
    return response.json();
  }
  if (!(await read("auth/me")).isDemo) throw new Error("La prueba requiere una sesión de demo");

  const cases = [
    ["inventario/productos", "products", "Producto no encontrado", "Volver a productos", record => record.name],
    ["proveedores", "suppliers", "Proveedor no encontrado", "Volver a proveedores", record => record.name],
    ["operaciones/movimientos", "movements", "Movimiento no encontrado", "Volver a movimientos", () => "Detalle de movimiento"],
    ["operaciones/ordenes", "purchase-orders", "Orden de compra no encontrada", "Volver a órdenes de compra", record => record.number],
  ];
  const fixtures = await Promise.all(cases.map(async ([, endpoint]) => (await read(endpoint))[0]));
  const missing = crypto.randomUUID();
  await page.setViewportSize({ width: 320, height: 760 });

  const anonymous = await page.context().browser().newContext();
  try {
    for (const [index, [route]] of cases.entries()) {
      const detail = origin + "/dashboard/" + route;
      for (const id of [fixtures[index].id, missing]) {
        const result = await anonymous.request.get(detail + "/" + id, { maxRedirects: 0 });
        const location = result.headers().location;
        if (result.status() !== 307 || !location || new URL(location, origin).pathname !== "/iniciar-sesion") {
          throw new Error("El enlace de ficha permitió distinguir registros sin sesión: " + route);
        }
      }
    }
  } finally {
    await anonymous.close();
  }

  for (const [index, [route, endpoint, message, label, title]] of cases.entries()) {
    const list = origin + "/dashboard/" + route;
    const fixture = fixtures[index];
    if (!fixture?.id) throw new Error(`La demo no tiene un registro en ${endpoint}`);
    const valid = await page.goto(`${list}/${fixture.id}`);
    if (valid?.status() !== 200) throw new Error(`Falló un enlace válido en ${route}`);
    await page.getByRole("heading", { level: 1, name: title(fixture), exact: true }).waitFor();

    for (const id of ["enlace-mal-copiado", missing]) {
      const response = await page.goto(`${list}/${id}`);
      if (response?.status() !== 404) throw new Error(`${route}/${id} devolvió ${response?.status()} en vez de 404`);
      const main = page.getByRole("main");
      await main.getByRole("heading", { level: 1, name: message, exact: true }).waitFor();
      await main.getByRole("button", { name: "Abrir o cerrar navegación", exact: true }).waitFor();
      const back = main.getByRole("link", { name: label, exact: true });
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) {
        throw new Error(`El aviso de ${route} desborda el panel móvil`);
      }
      await back.focus();
      await page.keyboard.press("Enter");
      await page.waitForURL(list);
    }
  }

  const publicPage = await page.goto(origin + "/ruta-publica-que-no-existe");
  if (publicPage?.status() !== 404) throw new Error("La ruta pública dejó de responder con 404");
  await page.getByRole("heading", { name: "Página no encontrada", exact: true }).waitFor();
  await page.getByRole("link", { name: "Volver al inicio", exact: true }).waitFor();
  return "Cuatro detalles válidos, enlaces rotos, regreso por teclado y página pública verificados";
}
