/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) {
    throw new Error("Abre una demo local de Inventra");
  }
  const session = await page.request.get(new URL("/api/v1/auth/me", base).href);
  if (!session.ok() || !(await session.json()).isDemo) throw new Error("La prueba requiere una demo local");

  const url = new URL("/api/v1/warehouses", base).href;
  const stock = "/dashboard/almacenes/stock";
  const cases = [
    ["/dashboard/operaciones/movimientos", "Nuevo movimiento", "Registrar movimiento", ["Almacén destino"], "Número de referencia"],
    [stock, "Ajustar stock", "Ajustar stock", ["Almacén"]],
    [stock, "Transferir stock", "Transferir stock", ["Almacén origen", "Almacén destino"]],
    ["/dashboard/almacenes/lotes", "Nuevo lote", "Crear lote", ["Almacén"], "Número de lote"],
    [stock, "Ajustar stock", "Ajustar stock", ["Almacén"], undefined, true],
  ];
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [path, open, title, fields, draftField, empty] of cases) {
    let release;
    const waitForLoading = new Promise(resolve => { release = resolve; });
    let recover = false;
    let pendingRequest;
    await page.route(url, (route) => {
      pendingRequest = waitForLoading.then(() => {
        if (recover) return route.continue();
        if (empty) return route.fulfill({ json: [] });
        return route.fulfill({ status: 503, json: { message: "Consulta temporalmente indisponible" } });
      });
      return pendingRequest;
    });
    try {
      await page.goto(new URL(path, base).href);
      await page.getByRole("button", { name: open, exact: true }).press("Enter");
      const dialog = page.getByRole("dialog", { name: title, exact: true });
      const warehouse = (name) => dialog.getByRole("combobox", { name, exact: true });
      await dialog.getByRole("status").filter({ hasText: "Consultando almacenes…" }).waitFor({ timeout: 5000 });
      for (const field of fields) {
        if (!(await warehouse(field).isDisabled())) throw new Error(title + " abre un selector durante la carga");
      }
      const draft = draftField && dialog.getByRole("textbox", { name: draftField, exact: true });
      if (draft) await draft.fill("BORRADOR-ALMACEN");
      release();
      if (empty) {
        await dialog.getByRole("status").filter({ hasText: "No hay almacenes registrados." }).waitFor();
        if (!(await warehouse(fields[0]).isDisabled())) throw new Error("La lista vacía abrió el selector");
        continue;
      }
      await dialog.getByRole("alert").filter({ hasText: "No se pudieron consultar los almacenes." }).waitFor();
      for (const field of fields) {
        if (!(await warehouse(field).isDisabled())) throw new Error(title + " abre un selector tras un fallo");
      }
      recover = true;
      await dialog.getByRole("button", { name: "Reintentar consulta de almacenes", exact: true }).press("Enter");
      await warehouse(fields[0]).click();
      await page.getByRole("option", { name: "Almacén Central", exact: true }).press("Enter");
      if (draft && (await draft.inputValue()) !== "BORRADOR-ALMACEN") throw new Error(title + " perdió el borrador");
      for (const field of fields) {
        if (await warehouse(field).isDisabled()) throw new Error(title + " no recuperó el selector");
      }
    } finally {
      release();
      await pendingRequest;
      await page.unroute(url);
    }
  }
  return "Carga, error, reintento y estado vacío de almacenes verificados";
}
