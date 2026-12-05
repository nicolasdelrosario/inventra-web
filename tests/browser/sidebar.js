/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const group = (name) => page.getByRole("button", { name, exact: true });
  const nav = page.getByRole("navigation", { name: "Navegación principal" });
  const products = nav.getByRole("link", { name: "Productos", exact: true });
  const movements = nav.getByRole("link", { name: "Movimientos", exact: true });
  const dialog = page.getByRole("dialog", { name: "Navegación" });
  const menuButton = page.getByRole("button", {
    name: "Abrir o cerrar navegación",
  });
  const menuTrigger = page.locator('[data-slot="sidebar-trigger"]');
  const desktopPanel = page.locator('[data-slot="sidebar-inner"]');
  const waitForTriggerFocus = () => page.waitForFunction(() =>
    document.activeElement?.matches('[data-slot="sidebar-trigger"]'));

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(new URL("/dashboard", page.url()).href);
  if (await menuTrigger.getAttribute("aria-expanded") === "false") await menuButton.press("Enter");
  await nav.waitFor();
  await nav.getByRole("link", { name: "Dashboard", exact: true }).press("Control+b");
  await page.locator('[data-slot="sidebar-inner"][inert]').waitFor({ state: "attached" });
  await waitForTriggerFocus();
  if (await menuTrigger.getAttribute("aria-expanded") !== "false") {
    throw new Error("El disparador no anuncia la navegación contraída");
  }
  await page.reload();
  if (await menuTrigger.getAttribute("aria-expanded") !== "false") {
    throw new Error("La navegación de escritorio se abrió al recargar");
  }
  await page.locator('[data-slot="sidebar-inner"][inert]').waitFor({ state: "attached" });
  await menuButton.press("Shift+Tab");
  if (await desktopPanel.evaluate(panel => panel.contains(document.activeElement))) {
    throw new Error("El foco entra en la navegación oculta de escritorio");
  }
  await menuButton.press("Enter");
  await nav.waitFor();
  await page.reload();
  await nav.waitFor();
  if (await menuTrigger.getAttribute("aria-expanded") !== "true") {
    throw new Error("La navegación de escritorio se cerró al recargar");
  }

  await group("Inventario").press("Enter");
  await products.waitFor();
  const panel = products.locator(
    "xpath=ancestor::*[@data-slot='collapsible-content']"
  );
  if (
    (await panel.evaluate(
      (element) => getComputedStyle(element).animationName
    )) !== "none"
  ) {
    throw new Error("El submenú anima con movimiento reducido");
  }
  await group("Inventario").press("Space");
  await products.waitFor({ state: "hidden" });

  await group("Inventario").click();
  await group("Operaciones").click();
  await products.waitFor({ state: "hidden" });
  await movements.click();
  await page.waitForURL("**/movimientos");
  await group("Inventario").click();
  await page.goBack();
  await page.goForward();
  await page.waitForURL("**/movimientos");
  await movements.waitFor();
  if ((await movements.getAttribute("aria-current")) !== "page") {
    throw new Error("El enlace del historial no anuncia la página actual");
  }

  await menuButton.press("Enter");
  await page.locator('[data-slot="sidebar-inner"][inert]').waitFor({ state: "attached" });
  await page.setViewportSize({ width: 390, height: 844 });
  await desktopPanel.waitFor({ state: "detached" });
  if (await menuTrigger.getAttribute("aria-expanded") !== "false") {
    throw new Error("La navegación móvil empezó abierta");
  }
  await menuButton.press("Enter");
  await dialog.waitFor();
  if (await menuTrigger.getAttribute("aria-expanded") !== "true" ||
    await menuTrigger.getAttribute("aria-controls") !== await dialog.getAttribute("id")) {
    throw new Error("El disparador no identifica la navegación móvil abierta");
  }
  await dialog.getByRole("button", { name: "Cerrar navegación" }).click();
  await dialog.waitFor({ state: "hidden" });
  await waitForTriggerFocus();
  await menuButton.press("Enter");
  await dialog.waitFor();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  await waitForTriggerFocus();
  if (await menuTrigger.getAttribute("aria-expanded") !== "false") {
    throw new Error("Escape no actualizó el estado del disparador");
  }
  if (!page.url().endsWith("/movimientos"))
    throw new Error("Cerrar cambió la ruta");

  await menuButton.click();
  await group("Inventario").click();
  await products.click();
  await page.waitForURL("**/productos");
  await dialog.waitFor({ state: "hidden" });
  return "Navegación verificada";
}
