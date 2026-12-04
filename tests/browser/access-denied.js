/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/dashboard/configuracion/usuarios", "/dashboard/auditoria"]) {
    await page.goto(`${origin}${path}`, { waitUntil: "domcontentloaded" });
    await page.waitForURL("**/acceso-restringido");
    await page.getByRole("heading", { name: "Acceso restringido", exact: true }).waitFor();
    await page.getByRole("link", { name: "Volver al resumen", exact: true }).click();
    await page.waitForURL("**/dashboard");
  }

  const denied = await page.request.get(`${origin}/api/v1/memberships/`);
  if (denied.status() !== 403) throw new Error("La API permitió consultar membresías");

  await page.context().clearCookies();
  await page.goto(`${origin}/dashboard/acceso-restringido`, { waitUntil: "domcontentloaded" });
  await page.waitForURL("**/iniciar-sesion");
  return "Permisos de acceso verificados";
}
