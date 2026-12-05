/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const address = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(address.hostname)) {
    throw new Error("Abre una demo local de Inventra");
  }
  const api = async (path, options) => {
    const response = await page.request.fetch(address.origin + "/api/v1" + path, options);
    if (!response.ok()) throw new Error(path + " respondió " + response.status());
    return response.json();
  };
  if (!(await api("/auth/me")).isDemo) throw new Error("La prueba requiere una demo temporal");

  const [[supplier], warehouses, [variant]] = await Promise.all([
    api("/suppliers"), api("/warehouses"), api("/purchase-orders/variant-options"),
  ]);
  const warehouse = warehouses.find(({ isActive }) => isActive);
  if (!warehouse) throw new Error("La prueba requiere un almacén activo");
  const input = {
    supplierId: supplier.id, warehouseId: warehouse.id,
    items: [{ productId: variant.productId, variantId: variant.id, orderedQuantity: 1, unitCostCents: 1234 }],
  };
  const order = await api("/purchase-orders", { method: "POST", data: input });
  const path = "/purchase-orders/" + order.id;
  const endpoint = address.origin + "/api/v1" + path;
  const detail = address.origin + "/dashboard/operaciones/ordenes/" + order.id + "?q=PO&status=draft&page=2";
  const editing = await page.context().newPage();
  const confirming = await page.context().newPage();
  let latest;

  const notes = (tab) => tab.getByRole("textbox", { name: "Notas", exact: true });
  const quantity = (tab) => tab.getByRole("spinbutton", { name: "Cantidad", exact: true });
  const save = (tab) => tab.getByRole("button", { name: "Guardar borrador", exact: true });
  const conflict = (tab) => tab.getByRole("alert").filter({ hasText: "La orden cambió desde que abriste esta versión." });
  const waitMutation = (tab, url, method) => tab.waitForResponse(
    (response) => response.url().startsWith(url) && response.request().method() === method
  );

  try {
    for (const [url, method, data] of [[endpoint, "PATCH", input], [endpoint + "/send", "POST", {}], [endpoint, "DELETE", undefined]]) {
      const response = await page.request.fetch(url, { method, data });
      if (response.status() !== 422) throw new Error("Una mutación aceptó una revisión ausente");
    }

    await page.setViewportSize({ width: 320, height: 850 });
    await Promise.all([page.goto(detail), editing.goto(detail), confirming.goto(detail)]);
    await confirming.getByRole("button", { name: "Registrar envío", exact: true }).click();
    await confirming.getByRole("alertdialog", { name: "¿Registrar el envío?", exact: true }).waitFor();

    await notes(page).fill("Notas de la pestaña anterior");
    await quantity(page).fill("3");
    const localCost = page.getByRole("textbox", { name: "Costo unitario (S/)", exact: true });
    await localCost.fill("9.50");

    for (const amount of ["12", "13"]) {
      await quantity(editing).fill(amount);
      await notes(editing).fill("Cambio guardado " + amount);
      const committed = waitMutation(editing, endpoint, "PATCH");
      await save(editing).click();
      if (!(await committed).ok()) throw new Error("Un guardado vigente fue rechazado");
      await save(editing).waitFor();
    }
    const staleSave = waitMutation(page, endpoint, "PATCH");
    await save(page).click();
    const response = await staleSave;
    if (response.status() !== 409 || (await response.json()).code !== "PURCHASE_ORDER_DRAFT_CHANGED") {
      throw new Error("Faltó el conflicto de revisión del formulario");
    }
    await conflict(page).waitFor();
    if (await notes(page).inputValue() !== "Notas de la pestaña anterior" ||
        await quantity(page).inputValue() !== "3" || await localCost.inputValue() !== "9.50" ||
        !(await save(page).isDisabled())) {
      throw new Error("El conflicto perdió cambios locales o permitió volver a enviar una versión obsoleta");
    }

    const staleSend = waitMutation(confirming, endpoint + "/send", "POST");
    await confirming.getByRole("button", { name: "Confirmar envío", exact: true }).click();
    if ((await staleSend).status() !== 409) throw new Error("Se registró un envío desde el diálogo anterior");
    await conflict(confirming).waitFor();
    const oldCancel = await page.request.delete(endpoint, { params: { expectedUpdatedAt: order.updatedAt } });
    if (oldCancel.status() !== 409) throw new Error("La cancelación aceptó una revisión obsoleta");

    const newTab = page.waitForEvent("popup");
    await conflict(page).getByRole("link", { name: "Abrir versión guardada en otra pestaña", exact: true }).click();
    latest = await newTab;
    await quantity(latest).waitFor();
    if (new URL(latest.url()).search !== new URL(detail).search) {
      throw new Error("La versión guardada perdió los filtros o la página del listado");
    }
    if (await quantity(latest).inputValue() !== "13" || await notes(latest).inputValue() !== "Cambio guardado 13") {
      throw new Error("La versión guardada perdió el último cambio");
    }
    await latest.getByRole("button", { name: "Cancelar borrador", exact: true }).click();
    const cancel = waitMutation(latest, endpoint, "DELETE");
    await latest.getByRole("button", { name: "Confirmar cancelación", exact: true }).click();
    if ((await cancel).status() !== 204) throw new Error("La cancelación de la versión vigente falló");
    await latest.getByText("Cancelado", { exact: true }).waitFor();
    await latest.getByText("Borrador cancelado", { exact: true }).waitFor();
    if (await quantity(page).inputValue() !== "3") throw new Error("Abrir la versión guardada alteró el borrador local");
    return "Dos guardados propios, conflicto entre pestañas, envío y cancelación de borrador verificados";
  } finally {
    await Promise.all([editing.close(), confirming.close(), latest?.close()]);
  }
}
