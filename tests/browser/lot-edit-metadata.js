/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) throw new Error("Abre una demo local de Inventra.");
  const api = new URL("/api/v1/", base).href;
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const read = async (path) => {
    const response = await page.request.get(api + path);
    assert(response.ok(), `No se pudo consultar ${path}.`);
    return response.json();
  };
  assert((await read("auth/me")).isDemo, "La prueba requiere una demo local nueva.");
  const original = (await read("lots")).find(lot => lot.lotNumber === "DEMO-CAF-LOTE-01");
  assert(original?.expirationDate && original.currentQuantity > 0, "Falta el lote de prueba con saldo.");
  const endpoint = api + "lots/" + original.id;
  const savedLot = async () => (await read("lots")).find(lot => lot.id === original.id);
  const concurrentSave = async (data) => {
    const response = await page.request.patch(endpoint, { data });
    assert(response.ok(), "No se pudo guardar la edición paralela.");
  };
  const sheet = page.getByRole("dialog", { name: "Editar lote", exact: true });
  const number = sheet.getByLabel("Número de lote", { exact: true });
  const expiry = sheet.getByLabel("Fecha de expiración", { exact: true });
  const save = sheet.getByRole("button", { name: "Guardar", exact: true });
  const open = async () => {
    await page.getByRole("button", { name: /^Acciones del lote DEMO-CAF-LOTE-01/ }).press("Enter");
    await page.getByRole("menuitem", { name: "Editar", exact: true }).press("Enter");
    await sheet.waitFor();
  };
  const submit = async (changes, status = 200) => {
    const pending = page.waitForResponse(response => response.url() === endpoint && response.request().method() === "PATCH");
    await save.press("Enter");
    const response = await pending;
    assert(response.status() === status, `La edición respondió con ${response.status()}.`);
    const data = response.request().postDataJSON();
    assert(Object.keys(data).length === Object.keys(changes).length &&
      Object.entries(changes).every(([field, value]) => data[field] === value), "La hoja envió metadatos sin editar.");
  };

  await page.setViewportSize({ width: 320, height: 830 });
  await page.goto(new URL("/dashboard/almacenes/lotes?lotId=" + original.id, base).href);
  await open();
  assert(await expiry.inputValue() === original.expirationDate.slice(0, 10), "La hoja no abrió con el vencimiento guardado.");
  assert(await save.getAttribute("aria-disabled") === "true", "La hoja permite guardar sin cambios.");
  const concurrentExpiry = "2099-12-15T00:00:00.000Z";
  await concurrentSave({ expirationDate: concurrentExpiry });
  const newNumber = original.lotNumber + "-REV";
  await number.fill(newNumber);
  await submit({ lotNumber: newNumber });
  await sheet.waitFor({ state: "hidden" });
  await page.getByText(newNumber, { exact: true }).waitFor();
  assert((await savedLot()).expirationDate === concurrentExpiry, "El cambio de número revirtió el vencimiento.");

  await open();
  const manufactureDate = "2099-12-10T00:00:00.000Z";
  await concurrentSave({ manufactureDate });
  await expiry.fill("2099-12-09");
  await submit({ expirationDate: "2099-12-09T00:00:00.000Z" }, 400);
  await sheet.getByRole("alert").filter({ hasText: /La fabricación registrada es del 10/ }).waitFor();
  assert(await expiry.inputValue() === "2099-12-09" && await save.evaluate(button => button === document.activeElement), "La edición rechazada perdió el borrador o el foco.");
  assert(await sheet.evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth), "La hoja desborda a 320 px.");
  assert((await savedLot()).expirationDate === concurrentExpiry, "La edición rechazada cambió el vencimiento.");

  await expiry.fill("");
  await submit({ expirationDate: null });
  await sheet.waitFor({ state: "hidden" });
  const saved = await savedLot();
  assert(saved.expirationDate === null && saved.manufactureDate === manufactureDate && saved.lotNumber === newNumber, "Se perdieron metadatos al borrar una fecha.");
  assert(saved.initialQuantity === original.initialQuantity && saved.currentQuantity === original.currentQuantity, "La edición modificó las cantidades.");
}
