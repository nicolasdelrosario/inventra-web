/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar el panel de filtros.");
  }
  const session = await page.request.get(origin + "/api/v1/auth/me");
  if (!session.ok() || !(await session.json()).isDemo) {
    throw new Error("La prueba requiere una sesión de demo.");
  }
  const response = await page.request.get(origin + "/api/v1/products/options?q=DEMO-CAF-500");
  if (!response.ok()) throw new Error("No se encontró el catálogo de la demo.");
  const coffee = (await response.json()).find(({ sku }) => sku === "DEMO-CAF-500");
  if (!coffee) throw new Error("Falta el café en el catálogo de la demo.");
  const query = new URLSearchParams({ filterFlag: "advancedFilters", filters: JSON.stringify([
    { id: "productId", operator: "inArray", variant: "multiSelect", value: [coffee.id], filterId: "producto" },
    { id: "initialQuantity", operator: "isBetween", variant: "range", value: ["1", "500"], filterId: "cantidad" },
    { id: "lotNumber", operator: "iLike", variant: "text", value: "DEMO-CAF", filterId: "lote" },
  ]) });
  const panel = page.getByRole("dialog", { name: "Filtros aplicados", exact: true });
  const add = panel.getByRole("button", { name: "Añadir filtro", exact: true });
  const reset = panel.getByRole("button", { name: "Quitar filtros", exact: true });
  const filtersFrom = (url) => JSON.parse(url.searchParams.get("filters") ?? "[]");
  const moveUp = async (handle) => {
    await handle.scrollIntoViewIfNeeded();
    const row = await handle.evaluateHandle((button) => button.closest('[role="listitem"]'));
    await handle.press("Space");
    await handle.and(page.locator("[data-dragging]")).waitFor();
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.keyboard.press("ArrowUp");
    await page.waitForFunction((row) =>
      row.getBoundingClientRect().top < row.previousElementSibling.getBoundingClientRect().top,
    row);
    await page.keyboard.press("Space");
    await row.dispose();
  };

  page.setDefaultTimeout(12000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: width === 320 ? 640 : 900 });
    await page.goto(origin + "/dashboard/almacenes/lotes?" + query);
    await page.getByRole("button", { name: "Filtros 3", exact: true }).press("Enter");
    await reset.waitFor();
    const fit = await panel.evaluate(async (dialog) => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      await Promise.all(dialog.getAnimations().map((animation) => animation.finished));
      const list = dialog.querySelector('[role="list"]');
      const rows = [...list.querySelectorAll('[role="listitem"]')];
      const bounds = dialog.getBoundingClientRect();
      const selection = dialog.querySelector('button[aria-label="Producto valor de filtros"]');
      const badge = selection.querySelector('[data-slot="badge"]');
      return {
        insideViewport: bounds.left >= -1 && bounds.right <= innerWidth + 1 && bounds.top >= -1 && bounds.bottom <= innerHeight + 1,
        fitsList: list.scrollWidth <= list.clientWidth,
        fitsBadge: badge.getBoundingClientRect().right <= selection.getBoundingClientRect().right,
        fitsRows: rows.every((row) => {
          const bounds = row.getBoundingClientRect();
          return [...row.querySelectorAll('button, input')].every((control) => {
            const rect = control.getBoundingClientRect();
            return rect.width === 0 || (rect.left >= bounds.left && rect.right <= bounds.right);
          });
        }),
        canScroll: list.scrollHeight > list.clientHeight,
      };
    });
    if (!fit.insideViewport || !fit.fitsList || !fit.fitsRows || !fit.fitsBadge || (width === 320 && !fit.canScroll)) {
      throw new Error(`El panel pierde controles a ${width} px: ${JSON.stringify(fit)}`);
    }
    if (!(await add.isVisible()) || !(await reset.isVisible())) {
      throw new Error("Las acciones del panel deben permanecer visibles.");
    }
  }

  const minimum = panel.getByRole("spinbutton", { name: "Cantidad inicial valor mínimo del filtro", exact: true });
  const nextMinimum = await minimum.evaluate((input) => String(Math.min(Number(input.min) + 1, Number(input.max))));
  await minimum.fill(nextMinimum);
  await page.waitForURL((url) => filtersFrom(url).some(
    (filter) => filter.id === "initialQuantity" && filter.value[0] === nextMinimum
  ));

  await panel.getByRole("combobox", { name: "Seleccionar operador de unión", exact: true }).press("Enter");
  await page.getByRole("option", { name: "O", exact: true }).press("Enter");
  await page.waitForURL((url) => url.searchParams.get("joinOperator") === "or");

  const reorder = panel.getByRole("button", { name: "Reordenar filtro de Cantidad inicial", exact: true });
  await moveUp(reorder);
  await page.waitForURL((url) => filtersFrom(url)[0]?.id === "initialQuantity");

  await panel.getByRole("button", { name: "Quitar filtro de Producto", exact: true }).press("Enter");
  await page.waitForURL((url) => filtersFrom(url).map(({ id }) => id).join(",") === "initialQuantity,lotNumber");
  await page.waitForFunction(() => document.activeElement?.textContent.trim() === "Añadir filtro");

  await page.setViewportSize({ width: 1440, height: 900 });
  const sort = new URLSearchParams({ sort: JSON.stringify([
    { id: "createdAt", desc: true }, { id: "lotNumber", desc: false },
  ]) });
  await page.goto(origin + "/dashboard/almacenes/lotes?" + sort);
  await page.getByRole("button", { name: "Ordenar 2", exact: true }).press("Enter");
  const sortPanel = page.getByRole("dialog", { name: "Ordenar por", exact: true });
  await moveUp(sortPanel.getByRole("button", { name: "Reordenar prioridad de Número de lote", exact: true }));
  await page.waitForURL((url) => JSON.parse(url.searchParams.get("sort") ?? "[]")[0]?.id === "lotNumber");

  return "Panel sin desplazamiento horizontal, combinación O, edición numérica, reordenamiento y foco verificados.";
}
