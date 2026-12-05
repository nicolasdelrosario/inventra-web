/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// Requiere una sesión local con dos empresas activas.
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  const getActiveCompany = async () => {
    const response = await page.request.get(`${origin}/api/v1/auth/me`);
    if (!response.ok()) throw new Error("No se pudo consultar la sesión local");
    return (await response.json()).companyId;
  };
  const openSelector = async () => {
    await page.getByRole("button", { name: "Abrir o cerrar navegación" }).click();
    const sidebar = page.getByRole("dialog", { name: "Navegación", exact: true });
    await sidebar.locator("[data-slot='sidebar-footer']").getByRole("button").click();
    await page.getByRole("menuitem", { name: "Cambiar de empresa", exact: true }).press("Enter");
    await page.getByRole("heading", { name: "Cambiar de empresa", exact: true }).waitFor();
  };

  await page.setViewportSize({ width: 320, height: 840 });
  await page.goto(`${origin}/dashboard`);
  const initialCompany = await getActiveCompany();
  await openSelector();
  const markedCompany = page.getByRole("button").filter({ hasText: "Empresa actual" });
  if (!(await markedCompany.isDisabled())) throw new Error("La empresa actual debe quedar marcada");
  await page.getByRole("link", { name: "Volver al Resumen", exact: true }).click();
  await page.waitForURL("**/dashboard");
  if (await getActiveCompany() !== initialCompany) throw new Error("Volver cambió la empresa");

  await openSelector();
  const otherCompany = page.getByRole("main").getByRole("button").and(page.locator("button:enabled")).first();
  await page.route(`${origin}/api/v1/auth/switch-company`, route => route.abort("failed"), { times: 1 });
  await otherCompany.press("Enter");
  await page.getByRole("alert").filter({ hasText: "No se pudo cambiar de empresa." }).waitFor();
  if (await getActiveCompany() !== initialCompany) throw new Error("Un fallo de conexión cambió la empresa");

  const documentRequest = page.waitForRequest(request =>
    request.resourceType() === "document" && new URL(request.url()).pathname === "/dashboard"
  );
  await otherCompany.press("Enter");
  await documentRequest;
  await page.waitForURL("**/dashboard");
  if (await getActiveCompany() === initialCompany) throw new Error("La empresa activa no cambió");

  return "Cambio móvil y cancelación verificados";
}
