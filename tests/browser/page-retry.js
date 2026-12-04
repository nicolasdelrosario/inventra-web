/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
async (page) => {
  const before = new URL(page.url());
  if (before.pathname !== "/dashboard/inventario/productos" || !before.search) {
    throw new Error("Abre el listado filtrado de Productos con un fallo de carga");
  }

  const alert = page.getByRole("alert").filter({ hasText: "No pudimos cargar esta página" });
  const navigation = page.getByRole("button", { name: "Abrir o cerrar navegación" });
  const retry = page.getByRole("button", { name: "Reintentar", exact: true });
  await alert.waitFor();
  await navigation.waitFor();

  const request = page.waitForRequest((request) => {
    const url = new URL(request.url());
    return url.pathname === before.pathname && request.headers().rsc === "1";
  });
  await retry.press("Enter");
  await request;
  await page.getByRole("heading", { name: "Productos", exact: true }).waitFor();
  await page.getByRole("columnheader", { name: /Nombre/ }).waitFor();
  await alert.waitFor({ state: "hidden" });

  if (page.url() !== before.href) throw new Error("El reintento cambió los filtros");
  return "Reintento accesible y filtros conservados";
}
