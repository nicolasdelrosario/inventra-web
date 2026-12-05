/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const view = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(view.hostname)) {
    throw new Error("Abre la aplicación local con una demo o un producto con adjuntos de prueba.");
  }
  const api = view.origin + "/api/v1";
  const auth = api + "/auth/me";
  const response = await page.request.get(auth);
  if (!response.ok()) throw new Error("La prueba requiere una sesión local.");
  const { isDemo } = await response.json();
  const exportButton = page.getByRole("button", { name: "Exportar", exact: true });
  const attachment = page.getByRole("button", { name: "Descargar Ficha técnica.pdf", exact: true });
  let endpoint = auth;
  if (isDemo) {
    view.pathname = "/dashboard/inventario/productos";
    view.search = "";
  } else {
    const entityId = view.pathname.match(/^\/dashboard\/inventario\/productos\/([0-9a-f-]{36})$/i)?.[1];
    if (!entityId) throw new Error("Abre un producto local con su ficha técnica de prueba.");
    const query = new URLSearchParams({ entityType: "product", entityId });
    const listing = await page.request.get(api + "/attachments?" + query);
    if (!listing.ok()) throw new Error("No se pudo recuperar la ficha técnica de prueba.");
    const file = (await listing.json()).find(({ fileName }) => fileName === "Ficha técnica.pdf");
    if (!file) throw new Error("Falta la ficha técnica de prueba.");
    endpoint = api + "/attachments/" + file.id + "/download";
  }
  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto(view.href);
  const release = Promise.withResolvers();
  const ready = Promise.withResolvers();
  const hold = async (route) => {
    ready.resolve();
    await release.promise;
    await route.continue().catch(() => undefined);
  };
  const downloads = [];
  const recordDownload = (file) => downloads.push(file.suggestedFilename());
  page.on("download", recordDownload);
  await page.route(endpoint, hold);
  try {
    const cancelled = page.waitForEvent("requestfailed", (request) => request.url() === endpoint);
    if (isDemo) {
      await exportButton.press("Enter");
      await page.getByRole("menuitem", { name: "Página actual", exact: true }).press("Enter");
    } else {
      await attachment.press("Enter");
    }
    await ready.promise;
    await page.getByRole("navigation", { name: "Ruta de navegación" })
      .getByRole("link", { name: "Dashboard", exact: true }).click();
    await page.waitForURL(view.origin + "/dashboard");
    if (!(await cancelled).failure()?.errorText.includes("ABORTED")) {
      throw new Error("La preparación siguió en curso después de salir.");
    }
    release.resolve();
    if (downloads.length) throw new Error("Se descargó un archivo de la vista anterior.");
  } finally {
    release.resolve();
    await page.unroute(endpoint, hold);
    page.off("download", recordDownload);
  }
  await page.goBack();
  const trigger = isDemo ? exportButton : attachment;
  await trigger.waitFor();
  if (await trigger.getAttribute("aria-disabled")) throw new Error("La descarga siguió bloqueada al regresar.");
  return isDemo ? "CSV cancelado al salir de su tabla." : "Adjunto cancelado al salir de su ficha.";
}
