/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const product = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(product.hostname) ||
      !/^\/dashboard\/inventario\/productos\/[0-9a-f-]{36}$/i.test(product.pathname)) {
    throw new Error("Abre la ficha local del producto con adjuntos de prueba.");
  }
  const api = product.origin + "/api/v1/";
  const sessionResponse = await page.request.get(api + "auth/me");
  const session = await sessionResponse.json();
  if (!sessionResponse.ok() || !session.companyId || session.isDemo) throw new Error("La prueba requiere una empresa local de ensayo.");
  const entityId = product.pathname.split("/").at(-1);
  const listing = url => url.pathname === "/api/v1/attachments" && url.searchParams.get("entityId") === entityId;
  const listResponse = await page.request.get(api + "attachments?" + new URLSearchParams({ entityType: "product", entityId }));
  if (!listResponse.ok()) throw new Error("No se pudieron consultar los adjuntos de prueba.");
  const files = await listResponse.json();
  const file = files.find(({ fileName }) => fileName === "Ficha técnica.pdf");
  const secondFile = files.find(({ fileName }) => fileName.startsWith("Plano histórico del almacén principal"));
  if (!file || !secondFile) throw new Error("Faltan los dos adjuntos de prueba.");
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  function gate() {
    let release;
    const wait = new Promise(resolve => { release = resolve; });
    return { wait, release };
  }

  await page.setViewportSize({ width: 320, height: 820 });
  const region = page.getByRole("region", { name: "Adjuntos", exact: true });
  const heading = region.getByRole("heading", { name: "Adjuntos", exact: true });
  const first = region.getByRole("button", { name: `Descargar ${file.fileName}`, exact: true });
  const second = region.getByRole("button", { name: `Descargar ${secondFile.fileName}`, exact: true });
  const listGate = gate();
  let listRequests = 0;
  const listHandler = async route => {
    listRequests++;
    if (listRequests === 1) return route.fulfill({ json: { items: [] } });
    await listGate.wait;
    return route.continue();
  };
  await page.route(listing, listHandler);
  try {
    await page.reload();
    await region.getByRole("alert").filter({ hasText: "No se pudieron cargar los adjuntos." }).waitFor();
    await region.getByRole("button", { name: "Reintentar", exact: true }).press("Enter");
    const retrying = region.getByRole("button", { name: "Reintentando…", exact: true });
    await retrying.waitFor();
    assert(await retrying.getAttribute("aria-disabled") === "true" &&
      await retrying.evaluate(button => button === document.activeElement), "El listado perdió el foco durante el reintento.");
    await retrying.press("Enter");
    listGate.release();
    await first.waitFor();
    assert(listRequests === 2, "Se repitió la consulta pendiente.");
    assert(await heading.evaluate(element => element === document.activeElement), "El foco no volvió a Adjuntos tras recuperar el listado.");
  } finally {
    listGate.release();
    await page.unroute(listing, listHandler);
  }

  const endpoint = api + "attachments/" + file.id + "/download";
  const downloadGate = gate();
  const confirmationGate = gate();
  let downloadRequests = 0;
  const downloadHandler = async route => {
    downloadRequests++;
    await downloadGate.wait;
    if (downloadRequests === 1) return route.fulfill({ status: 503 });
    if (downloadRequests === 2) {
      await confirmationGate.wait;
      return route.fulfill({
        headers: { "content-disposition": 'attachment; filename="respuesta.pdf"', "x-inventra-attachment-id": secondFile.id },
        body: "Respuesta correspondiente a otro archivo",
      });
    }
    return route.continue();
  };
  let unexpectedDownload = false;
  const markUnexpectedDownload = () => { unexpectedDownload = true; };
  await page.route(endpoint, downloadHandler);
  try {
    await page.keyboard.press("Tab");
    assert(await first.evaluate(button => button === document.activeElement), "El primer archivo no sigue al encabezado con Tab.");
    await first.press("Enter");
    const busy = region.getByRole("button", { name: `Descargando ${file.fileName}`, exact: true });
    await busy.waitFor();
    assert(await busy.getAttribute("aria-disabled") === "true" &&
      await busy.evaluate(button => button === document.activeElement), "El archivo perdió el foco durante la descarga.");
    await busy.press("Enter");
    downloadGate.release();
    const error = region.getByRole("alert").filter({ hasText: "No se pudo descargar el adjunto. Vuelve a intentarlo." });
    await error.waitFor();
    assert(downloadRequests === 1 && await first.getAttribute("aria-describedby") === await error.getAttribute("id") &&
      !await second.getAttribute("aria-describedby"), "El error no quedó asociado solo al archivo que falló.");
    assert(await first.evaluate(button => button === document.activeElement), "El botón perdió el foco al fallar.");

    page.on("download", markUnexpectedDownload);
    await first.press("Enter");
    await error.waitFor({ state: "hidden" });
    confirmationGate.release();
    await error.waitFor();
    assert(downloadRequests === 2 && !unexpectedDownload, "La ficha entregó una respuesta que identifica otro archivo.");
    page.off("download", markUnexpectedDownload);

    const completed = page.waitForEvent("download");
    await first.press("Enter");
    const saved = await completed;
    let bytes = 0;
    for await (const chunk of await saved.createReadStream()) bytes += chunk.length;
    assert(downloadRequests === 3 && saved.suggestedFilename() === file.fileName && bytes === file.sizeBytes,
      "El reintento no guardó el archivo esperado.");
  } finally {
    downloadGate.release();
    confirmationGate.release();
    page.off("download", markUnexpectedDownload);
    await page.unroute(endpoint, downloadHandler);
  }

  const confirmationUrl = api + "auth/me";
  const workspaceChanged = route => route.fulfill({
    json: { ...session, companyId: "00000000-0000-4000-8000-000000000001" },
  });
  let downloaded = false;
  const onDownload = () => { downloaded = true; };
  page.on("download", onDownload);
  await page.route(confirmationUrl, workspaceChanged);
  try {
    await first.press("Enter");
    await page.getByRole("alertdialog", { name: "La sesión cambió", exact: true }).waitFor();
    assert(!downloaded, "Se entregó el archivo después de que la comprobación devolvió otra sesión.");
  } finally {
    page.off("download", onDownload);
    await page.unroute(confirmationUrl, workspaceChanged);
  }
  await page.reload();
  await first.waitFor();
  assert(!await region.getByRole("alert").count(), "Se conservó un error anterior al volver a abrir la ficha.");
  const [firstBounds, secondBounds] = await Promise.all([first.boundingBox(), second.boundingBox()]);
  assert(firstBounds && secondBounds && Math.abs(firstBounds.x + firstBounds.width - secondBounds.x - secondBounds.width) < 1,
    "Los botones de descarga no se alinean con nombres largos.");
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "La ficha desborda en móvil.");
  return "Listado, foco, descarga recuperable y confirmación de sesión verificados.";
}
