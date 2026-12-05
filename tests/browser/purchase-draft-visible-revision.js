/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) throw new Error("Abre una demo local nueva.");
  const api = new URL("/api/v1/", base).href;
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  async function request(path, data) {
    const response = data ? await page.request.post(api + path, { data }) : await page.request.get(api + path);
    assert(response.ok(), path + " devolvió " + response.status());
    return response.json();
  }
  assert((await request("auth/me")).isDemo, "La prueba requiere una demo local nueva.");
  const seed = (await request("purchase-orders")).find(({ status }) => status === "draft");
  const original = await request("purchase-orders/" + seed.id);
  const [{ productId, variantId }] = original.items;
  const draft = await request("purchase-orders", {
    supplierId: original.supplierId, warehouseId: original.warehouseId,
    items: [{ productId, variantId, unitCostCents: 800, orderedQuantity: 2 }],
  });
  const resource = "purchase-orders/" + draft.id;
  const endpoint = api + resource;
  const path = "/dashboard/operaciones/ordenes/" + draft.id;
  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto(new URL(path, base).href);

  const quantity = page.getByRole("spinbutton", { name: "Cantidad", exact: true });
  const cost = page.getByRole("textbox", { name: "Costo unitario (S/)", exact: true });
  const notes = page.getByRole("textbox", { name: "Notas", exact: true });
  const discard = page.getByRole("button", { name: "Descartar cambios", exact: true });
  const save = page.getByRole("button", { name: "Guardar borrador", exact: true });
  const send = page.getByRole("button", { name: "Registrar envío", exact: true });
  const cancel = page.getByRole("button", { name: "Cancelar borrador", exact: true });
  const sendAvailable = send.and(page.locator(":enabled"));
  const blocked = async () => await send.isDisabled() && await cancel.isDisabled();
  const savedQuantity = page.getByRole("table", { name: "Partidas de la orden" }).getByRole("cell").first();

  await sendAvailable.waitFor();
  await quantity.fill("7");
  await page.getByRole("status").filter({ hasText: "Guarda o descarta los cambios" }).waitFor();
  assert(await blocked(), "Se puede enviar o cancelar con una cantidad sin guardar.");
  await quantity.fill("2");
  await cost.fill("8,00");
  await sendAvailable.waitFor();
  assert(await discard.count() === 0, "Un formato equivalente dejó cambios pendientes.");
  await page.getByRole("button", { name: "Añadir partida", exact: true }).press("Enter");
  assert(await blocked(), "Añadir una partida no bloqueó las transiciones.");
  await page.getByRole("button", { name: "Quitar partida 2", exact: true }).press("Enter");
  await sendAvailable.waitFor();

  await quantity.fill("9");
  await notes.fill("Cambios para descartar");
  assert(await blocked(), "Se puede cambiar el estado tras editar las notas.");
  await discard.press("Enter");
  await sendAvailable.waitFor();
  const editor = page.getByRole("heading", { name: "Editar borrador", exact: true });
  assert(await editor.evaluate(element => element === document.activeElement) &&
    await quantity.inputValue() === "2" && await notes.inputValue() === "",
    "El descarte no restauró el borrador guardado o el foco del editor.");

  let releaseSave;
  let releaseRefresh;
  let releaseSend;
  const saveGate = new Promise(resolve => { releaseSave = resolve; });
  const refreshGate = new Promise(resolve => { releaseRefresh = resolve; });
  const sendGate = new Promise(resolve => { releaseSend = resolve; });
  const patch = async (route) => {
    if (route.request().method() === "PATCH") await saveGate;
    return route.continue();
  };
  const refreshRequest = request => new URL(request.url()).pathname === path && request.headers().rsc === "1";
  const matchPage = url => url.pathname === path;
  const refresh = async (route) => {
    if (refreshRequest(route.request())) await refreshGate;
    return route.continue();
  };
  const transition = async (route) => {
    await sendGate;
    return route.continue();
  };
  await page.route(endpoint, patch);
  await page.route(matchPage, refresh);
  await page.route(endpoint + "/send", transition);
  try {
    await quantity.fill("7");
    await notes.fill("Entrega actualizada");
    const patched = page.waitForRequest(request => request.url() === endpoint && request.method() === "PATCH");
    await save.press("Enter");
    await patched;
    assert(await blocked() && await quantity.isDisabled(), "El detalle permitió editar o enviar mientras guardaba.");
    const refreshing = page.waitForRequest(refreshRequest);
    releaseSave();
    await refreshing;
    assert(await blocked() && (await savedQuantity.innerText()).trim().endsWith("2"),
      "Se habilitó el envío antes de mostrar la revisión guardada.");
    releaseRefresh();
    await sendAvailable.waitFor();
    assert((await savedQuantity.innerText()).trim().endsWith("7"), "El resumen sigue mostrando la cantidad anterior.");

    await send.press("Enter");
    const sending = page.waitForRequest(request => request.url() === endpoint + "/send" && request.method() === "POST");
    await page.getByRole("button", { name: "Confirmar envío", exact: true }).press("Enter");
    const submitted = await sending;
    assert(await blocked() && await quantity.isDisabled() && await notes.isDisabled(),
      "La edición no quedó bloqueada durante el envío.");
    const saved = await request(resource);
    assert(submitted.postDataJSON().expectedUpdatedAt === saved.updatedAt, "Se intentó enviar otra revisión.");
    releaseSend();
    await page.getByText("Enviado", { exact: true }).waitFor();
    const sent = await request(resource);
    assert(sent.status === "sent" && sent.items[0].orderedQuantity === 7 && sent.notes === "Entrega actualizada",
      "La orden enviada no coincide con la versión revisada.");
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      "El detalle desborda a 320 px.");
  } finally {
    releaseSave();
    releaseRefresh();
    releaseSend();
    await page.unroute(endpoint, patch);
    await page.unroute(matchPage, refresh);
    await page.unroute(endpoint + "/send", transition);
  }
}
