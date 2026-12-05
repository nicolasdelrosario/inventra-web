/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) {
    throw new Error("Abre una instancia local con registros en Kardex y stock");
  }

  const container = '[data-slot="table-container"]';
  const help = page.getByText("Desplázate hacia los lados o usa las flechas.", { exact: true });
  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto(new URL("/dashboard/operaciones/kardex", base).href);
  const kardex = page.getByRole("region", { name: "Kardex", exact: true });
  const viewOptions = page.getByRole("combobox", { name: "Mostrar u ocultar columnas", exact: true });
  await kardex.waitFor();
  await help.waitFor();
  if (await kardex.getAttribute("aria-describedby") !== await help.getAttribute("id")) {
    throw new Error("La región de Kardex no anuncia la ayuda");
  }
  await viewOptions.press("Tab");
  const hasVisibleFocus = await kardex.evaluate(node => {
    const frame = getComputedStyle(node.parentElement);
    return node.matches(":focus-visible") && frame.outlineWidth === "2px" && frame.outlineStyle === "solid";
  });
  if (!hasVisibleFocus) {
    throw new Error("Tab no enfoca el contenedor de Kardex con un indicador visible");
  }
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(selector => document.querySelector(selector)?.scrollLeft > 0, container);
  await page.keyboard.press("ArrowLeft");
  await page.waitForFunction(selector => document.querySelector(selector)?.scrollLeft === 0, container);
  await page.keyboard.press("Tab");
  if (!(await kardex.evaluate(node => document.activeElement?.matches("th button") && node.contains(document.activeElement)))) {
    throw new Error("Tab no continúa hacia los encabezados de Kardex");
  }

  await viewOptions.click();
  const options = page.getByRole("option");
  await options.first().waitFor();
  for (const label of await options.allTextContents()) {
    if (label.trim() !== "Saldo") await options.getByText(label.trim(), { exact: true }).click();
  }
  await page.keyboard.press("Escape");
  await kardex.waitFor({ state: "hidden" });
  await help.waitFor({ state: "hidden" });
  if (await page.locator(container).getAttribute("tabindex") !== null) {
    throw new Error("Kardex conserva una parada de foco después de ocultar columnas");
  }

  await page.goto(new URL("/dashboard/reportes?report=stock", base).href);
  const report = page.getByRole("region", { name: "Tabla del reporte", exact: true });
  await report.waitFor();
  await help.waitFor();
  if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) {
    throw new Error("El reporte ensancha la página en móvil");
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await report.waitFor({ state: "hidden" });
  await help.waitFor({ state: "hidden" });
  if (await page.locator(container).getAttribute("tabindex") !== null) {
    throw new Error("El reporte conserva una parada de foco cuando cabe");
  }
  return "Desplazamiento por teclado, visibilidad de columnas y ajuste de reportes verificados";
}
