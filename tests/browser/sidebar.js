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

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(new URL("/dashboard", page.url()).href);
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

  await page.setViewportSize({ width: 390, height: 844 });
  await menuButton.click();
  await dialog.getByRole("button", { name: "Cerrar navegación" }).click();
  await dialog.waitFor({ state: "hidden" });
  await menuButton.click();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "hidden" });
  if (!page.url().endsWith("/movimientos"))
    throw new Error("Cerrar cambió la ruta");

  await menuButton.click();
  await group("Inventario").click();
  await products.click();
  await page.waitForURL("**/productos");
  await dialog.waitFor({ state: "hidden" });
  return "Navegación verificada";
}
