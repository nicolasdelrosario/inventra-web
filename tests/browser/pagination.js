/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) {
    throw new Error("Usa una instancia local de Inventra");
  }

  const response = await page.request.get(new URL("/api/v1/products", base).href);
  const products = response.ok() ? await response.json() : [];
  if (!Array.isArray(products) || products.length < 2) {
    throw new Error("La sesión de prueba necesita al menos dos productos activos");
  }

  const path = new URL("/dashboard/inventario/productos", base).href;
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(path + "?page=-1&perPage=0");
  await page.getByText(/^Página 1 de \d+$/).waitFor();

  await page.goto(path + "?page=2147483647&perPage=1");
  await page.getByRole("status").filter({ hasText: "Esta página ya no está disponible." }).waitFor();
  const recovery = page.getByRole("button", { name: /^Ir a la página \d+$/ });
  const last = (await recovery.innerText()).match(/\d+$/)?.[0];
  if (!last || Number(last) < 2) throw new Error("Falta la última página disponible");
  await recovery.press("Enter");
  await page.getByText(`Página ${last} de ${last}`, { exact: true }).waitFor();

  await page.getByRole("button", { name: "Filtros", exact: true }).click();
  const name = products[0].name;
  await page.locator('input[placeholder="Buscar por nombre..."]:visible').fill(name);
  await page.waitForURL((url) => url.searchParams.get("name") === name && url.searchParams.get("page") === "1");
  await page.keyboard.press("Escape");
  await page.getByText(/^Página 1 de \d+$/).waitFor();
  if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) {
    throw new Error("La tabla desborda el ancho móvil");
  }

  return "Paginación inválida, recuperación por teclado y reinicio de página verificados";
}
