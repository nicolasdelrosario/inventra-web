/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// Requiere una sesión local de administrador con otra empresa activa.
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  const original = await (await page.request.get(`${origin}/api/v1/auth/me`)).json();
  const secondTab = await page.context().newPage();
  try {
    await secondTab.setViewportSize({ width: 320, height: 840 });
    const scopedRequest = secondTab.waitForRequest(request => request.url().endsWith("/inventory-alerts/unread-count"));
    await secondTab.goto(`${origin}/dashboard/inventario/productos`);
    const expected = (await scopedRequest).headers()["x-inventra-workspace"];
    if (!expected?.includes(original.companyId)) throw new Error("La solicitud no conserva el contexto de la vista");

    await secondTab.getByRole("button", { name: "Nuevo producto", exact: true }).click();
    const draft = secondTab.getByPlaceholder("Nombre", { exact: true });
    await draft.fill("Borrador de prueba entre pestañas");

    await page.goto(`${origin}/seleccionar-empresa`);
    const options = page.getByRole("main").getByRole("button").and(page.locator("button:enabled"));
    await options.first().press("Enter");
    await page.waitForURL("**/dashboard");

    const notice = secondTab.getByRole("alertdialog", { name: "La sesión cambió", exact: true });
    await notice.waitFor();
    if (await draft.inputValue() !== "Borrador de prueba entre pestañas") throw new Error("Se perdió el borrador antes de confirmar");
    const staleRequest = await secondTab.request.get(`${origin}/api/v1/inventory-alerts/unread-count`, {
      headers: { "x-inventra-workspace": expected },
    });
    if (staleRequest.status() !== 409) throw new Error("La API procesó una vista de otra empresa");

    await notice.getByRole("button", { name: "Continuar con la sesión actual", exact: true }).press("Enter");
    await secondTab.waitForURL("**/dashboard");
    const current = await (await secondTab.request.get(`${origin}/api/v1/auth/me`)).json();
    if (current.companyId === original.companyId) throw new Error("La pestaña conservó la empresa anterior");
    return "Pestaña, borrador y contexto comprobados";
  } finally {
    await secondTab.close();
  }
}
