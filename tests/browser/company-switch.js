/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// Requiere una sesión local con dos empresas activas.
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  const getSession = async () => {
    const response = await page.request.get(`${origin}/api/v1/auth/me`);
    if (!response.ok()) throw new Error("No se pudo consultar la sesión local");
    return response.json();
  };
  const getActiveCompany = async () => (await getSession()).companyId;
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
  const { userId } = await getSession();
  const companies = await (await page.request.get(`${origin}/api/v1/auth/my-companies`)).json();
  let release;
  const heldResponse = new Promise(resolve => { release = resolve; });
  const endpoint = `${origin}/api/v1/auth/switch-company`;
  await page.route(endpoint, async route => {
    const { companyId } = route.request().postDataJSON();
    await heldResponse;
    return route.fulfill({ json: { companyId, userId, role: companies.find(company => company.companyId === companyId).role } });
  }, { times: 1 });
  try {
    const response = page.waitForResponse(result => result.url() === endpoint);
    await otherCompany.press("Enter");
    const switching = page.getByRole("button", { name: /Cambiando…/ });
    await switching.waitFor();
    const retainedFocus = await switching.isDisabled() && await switching.evaluate(button => button === document.activeElement);
    release();
    await response;
    if (!retainedFocus) throw new Error("La activación pendiente perdió el foco o quedó disponible.");
    const error = page.getByRole("alert").filter({ hasText: "No se pudo confirmar el cambio de empresa." });
    await error.waitFor();
    if (!page.url().includes("/seleccionar-empresa") || await getActiveCompany() !== initialCompany ||
      !await otherCompany.evaluate(button => button === document.activeElement) ||
      await otherCompany.getAttribute("aria-describedby") !== await error.getAttribute("id")) {
      throw new Error("Se abandonó el selector o se perdió el reintento sin confirmar la sesión.");
    }
  } finally {
    release();
    await page.unroute(endpoint);
  }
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
