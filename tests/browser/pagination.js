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
  const firstPage = page.getByText(/^Página 1 de \d+$/).filter({ visible: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(path + "?page=-1&perPage=0");
  await firstPage.waitFor();

  await page.goto(path + "?page=2147483647&perPage=1");
  await page.getByRole("status").filter({ hasText: "Esta página ya no está disponible." }).waitFor();
  const recovery = page.getByRole("button", { name: /^Ir a la página \d+$/ });
  const last = (await recovery.innerText()).match(/\d+$/)?.[0];
  if (!last || Number(last) < 2) throw new Error("Falta la última página disponible");
  await recovery.press("Enter");
  await page.getByText(`Página ${last} de ${last}`, { exact: true }).filter({ visible: true }).waitFor();

  async function checkBoundary(buttonName, target) {
    const button = page.getByRole("button", { name: buttonName, exact: true });
    await button.press("Enter");
    await page.waitForURL((url) => url.searchParams.get("page") === String(target));
    const label = page.getByText(`Página ${target} de ${last}`, { exact: true });
    await label.waitFor();
    await page.getByRole("button", { name: "Exportar", exact: true }).waitFor();
    if (!await button.evaluate((element) => document.activeElement === element)) {
      throw new Error(`El botón «${buttonName}» pierde el foco en la página ${target}.`);
    }
    if (!await button.isDisabled() || await button.getAttribute("tabindex") !== "-1") {
      throw new Error(`El botón «${buttonName}» sigue disponible en la página ${target}.`);
    }
    if (!await button.evaluate(async (element) => {
      await Promise.allSettled(element.getAnimations().map((animation) => animation.finished));
      return Number(getComputedStyle(element).opacity) < 1;
    })) {
      throw new Error(`El botón «${buttonName}» no muestra su estado inactivo.`);
    }
  }

  await page.goto(path + `?page=${Number(last) - 1}&perPage=1`);
  await checkBoundary("Ir a la página siguiente", Number(last));
  await page.goto(path + "?page=2&perPage=1");
  await checkBoundary("Ir a la página anterior", 1);

  await page.setViewportSize({ width: 1280, height: 850 });
  await page.goto(path + "?page=1&perPage=1");
  await checkBoundary("Ir a la última página", Number(last));
  await checkBoundary("Ir a la primera página", 1);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(path + `?page=${last}&perPage=1`);

  const filters = page.getByRole("button", { name: /^Filtros(?: \d+)?$/ });
  await filters.click();
  const name = products[0].name;
  await page.locator('input[placeholder="Buscar por nombre..."]:visible').fill(name);
  await page.waitForURL((url) => url.searchParams.get("name") === name && url.searchParams.get("page") === "1");
  await page.keyboard.press("Escape");
  await firstPage.waitFor();

  const selectPage = page.getByRole("checkbox", { name: "Seleccionar todas las filas de esta página", exact: true });
  await selectPage.waitFor();
  const firstRow = page.getByRole("checkbox", { name: "Seleccionar fila", exact: true }).first();
  const selection = page.getByText(/^1 de \d+ filas? seleccionadas?\.$/);
  await firstRow.check();
  await selection.waitFor();
  await firstRow.uncheck();
  await selection.waitFor({ state: "hidden" });

  const emptyFilter = `sin-coincidencias-${Date.now()}`;
  const nameFilter = page.locator('input[placeholder="Buscar por nombre..."]:visible');
  const emptyStatus = page.getByRole("status").filter({ hasText: "Sin resultados." });
  await filters.click();
  await nameFilter.fill(emptyFilter);
  await page.waitForURL((url) => url.searchParams.get("name") === emptyFilter);
  await page.keyboard.press("Escape");
  await emptyStatus.waitFor();
  if (!(await selectPage.isDisabled())) throw new Error("La tabla vacía permite seleccionar la página");
  if (await page.getByRole("combobox", { name: "Filas por página", exact: true }).count()) {
    throw new Error("La tabla vacía aún muestra el pie de paginación");
  }
  await filters.click();
  await nameFilter.fill(name);
  await page.waitForURL((url) => url.searchParams.get("name") === name);
  await page.keyboard.press("Escape");
  await firstPage.waitFor();
  await emptyStatus.waitFor({ state: "hidden" });
  if (!(await selectPage.isEnabled())) throw new Error("La selección no reapareció al volver a los resultados");

  if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) {
    throw new Error("La tabla desborda el ancho móvil");
  }

  return "Paginación, selección, filtros vacíos y recuperación por teclado verificados";
}
