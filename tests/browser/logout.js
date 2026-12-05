/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url()).origin;
  const menu = page.locator('[data-sidebar="footer"]').getByRole("button");
  const logout = page.getByRole("menuitem", { name: "Cerrar sesión", exact: true });
  const logoutError = page.getByText("No se pudo cerrar la sesión. Inténtalo de nuevo.", { exact: true });
  const sessionStatus = async () => (await page.request.get(`${base}/api/v1/auth/me`)).status();

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${base}/dashboard`, { waitUntil: "load" });
  await page.getByRole("heading", { name: "Resumen", exact: true }).waitFor();

  const endpoint = "**/api/v1/auth/logout";
  await page.route(endpoint, (route) => route.fulfill({
    status: 503,
    json: { message: "synthetic logout failure" },
  }));
  try {
    await menu.click();
    await logout.press("Enter");
    await logoutError.waitFor();
    if (!page.url().endsWith("/dashboard") || await sessionStatus() !== 200) {
      throw new Error("El cierre fallido alteró la sesión o el espacio visible");
    }
  } finally {
    await page.unroute(endpoint);
  }

  await logoutError.waitFor({ state: "hidden" });
  await page.route(endpoint, route => route.fulfill({ status: 204 }), { times: 1 });
  await menu.click();
  await logout.press("Enter");
  await logoutError.waitFor();
  if (!page.url().endsWith("/dashboard") || await sessionStatus() !== 200) {
    throw new Error("La interfaz dio por terminada una sesión que seguía activa");
  }

  await menu.click();
  await logout.click();
  await page.waitForURL("**/iniciar-sesion");
  if (await sessionStatus() !== 401) throw new Error("La sesión sigue activa después del cierre");
  return "Cierre confirmado";
}
