/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) throw new Error("Abre una demo local nueva.");
  const api = new URL("/api/v1/", base).href;
  const auth = api + "auth/me";
  const tableUrl = new URL("/dashboard/inventario/productos?perPage=1", base).href;
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const readSession = async () => {
    const response = await page.request.get(auth);
    assert(response.ok(), "La demo local requiere una sesión autenticada.");
    return response.json();
  };
  let session = await readSession();
  assert(session.isDemo, "La prueba requiere una demo local.");
  await page.setViewportSize({ width: 320, height: 850 });
  const table = page.getByRole("table", { name: "Productos", exact: true });
  const row = table.getByRole("checkbox", { name: "Seleccionar fila", exact: true });
  const sku = table.getByRole("cell").filter({ hasText: /^DEMO-/ });
  const menu = page.getByRole("button", { name: "Exportar", exact: true });
  const bar = page.getByRole("toolbar", { name: "Acciones de selección" });
  const exportSelection = bar.getByRole("button", { name: "Exportar selección", exact: true });
  async function openTable() {
    const authenticated = page.waitForResponse(response => response.url() === auth && response.ok());
    await page.goto(tableUrl);
    await authenticated;
    await sku.waitFor();
  }
  async function downloadText(file) {
    let text = "";
    for await (const chunk of await file.createReadStream()) text += chunk.toString();
    return text;
  }

  await openTable();
  const visibleSku = await sku.innerText();
  await row.check();
  let checks = 0;
  let allowCheck;
  const held = new Promise(resolve => { allowCheck = resolve; });
  const holdSession = async (route) => {
    checks++;
    await held;
    return route.continue();
  };
  await page.route(auth, holdSession);
  try {
    const file = page.waitForEvent("download");
    const pending = bar.getByRole("button", { name: "Preparando CSV…", exact: true });
    await exportSelection.press("Enter");
    await pending.waitFor();
    assert(await pending.evaluate(button => button === document.activeElement) && await menu.isDisabled(),
      "La espera perdió el foco o dejó activo el menú de exportación.");
    await pending.press("Enter");
    await bar.getByRole("button", { name: "Limpiar selección", exact: true }).press("Enter");
    await bar.waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Ir a la página siguiente" }).press("Enter");
    await page.waitForURL(url => url.searchParams.get("page") === "2");
    await table.getByRole("cell", { name: visibleSku, exact: true }).waitFor({ state: "hidden" });
    allowCheck();
    const csv = await file;
    assert(csv.suggestedFilename() === "productos-seleccion.csv" &&
      (await downloadText(csv)).includes(visibleSku) && checks === 1,
      "El CSV cambió el alcance inicial o repitió la comprobación.");
  } finally {
    allowCheck();
    await page.unroute(auth, holdSession);
  }
  await page.getByRole("button", { name: "Ir a la página anterior" }).press("Enter");
  await table.getByRole("cell", { name: visibleSku, exact: true }).waitFor();

  const failSession = (route) => route.fulfill({ status: 503 });
  await page.route(auth, failSession, { times: 1 });
  const currentPage = page.getByRole("menuitem", { name: "Página actual", exact: true });
  await menu.press("Enter");
  await currentPage.press("Enter");
  await page.getByText("No se pudo exportar el CSV. Vuelve a intentarlo.", { exact: true }).waitFor();
  await menu.press("Enter");
  const retry = page.waitForEvent("download");
  await currentPage.press("Enter");
  const retried = await retry;
  assert(retried.suggestedFilename() === "products-pagina-1.csv" &&
    (await downloadText(retried)).includes(visibleSku), "Falló el reintento de la página visible.");

  const scopes = [
    { control: currentPage },
    { control: page.getByRole("menuitem", { name: "Selección visible (1)", exact: true }), select: true },
    { control: exportSelection, select: true, bar: true },
  ];
  let downloads = 0;
  const downloaded = () => { downloads++; };
  page.on("download", downloaded);
  try {
    for (const [index, scope] of scopes.entries()) {
      await openTable();
      if (scope.select) await row.check();
      if (!scope.bar) await menu.press("Enter");
      await scope.control.waitFor();
      await page.context().clearCookies();
      const replacement = await page.request.post(api + "demo/start", {
        headers: { "x-inventra-review-ip": "203.0.113." + (177 + index) },
      });
      assert(replacement.ok(), "No se inició la demo de reemplazo.");
      const current = await readSession();
      assert(current.companyId !== session.companyId, "No cambió la empresa activa.");
      session = current;
      await scope.control.press("Enter");
      await page.getByRole("alertdialog", { name: "La sesión cambió", exact: true }).waitFor();
      assert(downloads === 0, "Se descargaron filas de la vista anterior.");
    }
  } finally {
    page.off("download", downloaded);
  }
}
