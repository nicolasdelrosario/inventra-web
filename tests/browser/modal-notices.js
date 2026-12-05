/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para probar los avisos de proveedores");
  }
  const frontToast = '[data-sonner-toast][data-front="true"]';
  const sheetSelector = '[data-slot="sheet-content"][data-state="open"]';
  const region = page.getByRole("region", { name: /^Avisos\b/ });
  const assertAbovePanel = async (panelSelector, message) => {
    await region.getByText(message, { exact: true }).waitFor();
    await page.waitForFunction(({ frontToast, panelSelector, message }) => {
      const panel = document.querySelector(panelSelector);
      const toast = document.querySelector(frontToast);
      if (!panel || !toast || toast.querySelector("[data-title]")?.textContent !== message) return false;
      const bounds = toast.getBoundingClientRect();
      return getComputedStyle(toast).opacity === "1" && bounds.top >= 0 &&
        bounds.bottom <= panel.getBoundingClientRect().top;
    }, { frontToast, panelSelector, message }, { timeout: 2500 });
  };
  const created = "Proveedor creado";
  const rejected = "No se pudo registrar el proveedor. Comprueba la conexión y vuelve a intentarlo.";
  const simulateFailure = (route) => route.fulfill({ status: 503, json: { message: rejected } });

  for (const width of [390, 1366]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(origin + "/dashboard/proveedores");
    await page.getByText(/Estás en una demo temporal/).waitFor();
    const open = page.getByRole("button", { name: "Nuevo proveedor", exact: true });
    const sheet = page.getByRole("dialog", { name: "Crear proveedor", exact: true });
    const name = sheet.getByLabel("Nombre", { exact: true });
    const submit = sheet.getByRole("button", { name: "Crear", exact: true });
    const supplier = `Proveedor avisos ${Date.now()}`;

    await open.click();
    await name.fill(supplier);
    await submit.click();
    await region.getByText(created, { exact: true }).waitFor();
    await sheet.waitFor({ state: "hidden" });
    await open.click();
    await assertAbovePanel(sheetSelector, created);
    await name.fill("Proveedor pendiente");
    await region.getByText(created, { exact: true }).waitFor({ state: "detached" });
    await page.waitForFunction(() => {
      const sheet = document.querySelector('[data-slot="sheet-content"][data-state="open"]');
      return sheet?.getBoundingClientRect().top === 0;
    });
    if (!await name.evaluate(input => input === document.activeElement)) {
      throw new Error("El campo perdió el foco al retirarse el aviso");
    }

    await page.route("**/api/v1/suppliers", simulateFailure);
    try {
      await submit.click();
      await assertAbovePanel(sheetSelector, rejected);
      if (await name.inputValue() !== "Proveedor pendiente") throw new Error("Se perdió el valor del formulario");
      await sheet.getByRole("button", { name: "Cancelar", exact: true }).click();
    } finally {
      await page.unroute("**/api/v1/suppliers", simulateFailure);
    }

    await page.getByRole("button", { name: `Acciones para ${supplier}`, exact: true }).click();
    await page.getByRole("menuitem", { name: "Eliminar", exact: true }).click();
    await assertAbovePanel(width === 390 ? '[data-slot="drawer-content"]' : '[data-slot="alert-dialog-content"]', rejected);
    await page.getByRole(width === 390 ? "dialog" : "alertdialog", { name: "Eliminar proveedor" })
      .getByRole("button", { name: "Cancelar", exact: true }).click();
  }

  return "Avisos de éxito y error, foco, espacio y confirmaciones verificados en móvil y escritorio";
}
