/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar el orden del Kardex.");
  }
  const api = origin + "/api/v1/";
  async function request(path, data) {
    const response = await page.request.fetch(api + path, data ? { method: "POST", data } : {});
    if (!response.ok()) throw new Error(`${path} respondió con ${response.status()}.`);
    return response.json();
  }
  if (!(await request("auth/me")).isDemo) throw new Error("La prueba requiere una demo.");

  const positions = (await request("stocks"))
    .filter(({ productName }) => productName === "Café Andino 500 g")
    .sort((a, b) => a.warehouseId.localeCompare(b.warehouseId));
  if (positions.length !== 2 || positions[0].variantId !== positions[1].variantId) {
    throw new Error("La demo requiere la misma variante de café en dos almacenes.");
  }
  const [firstPosition, secondPosition] = positions;
  const lots = await request("lots");
  const marker = Date.now();
  const older = `ORDEN-ANTES-${marker}`;
  const newer = `ORDEN-DESPUES-${marker}`;
  const entry = async ({ productId, variantId, warehouseId }, referenceNumber) => {
    const lot = lots.find((row) => row.productId === productId && row.variantId === variantId &&
      row.warehouseId === warehouseId && row.lotNumber === "DEMO-CAF-LOTE-01");
    if (!lot) throw new Error("Falta el lote de la posición.");
    await request("movements", {
      type: "entry", reason: "purchase", referenceNumber, warehouseDestinationId: warehouseId,
      items: [{ productId, variantId, lotId: lot.id, quantity: 1, unitCostCents: 1000 }],
    });
  };
  await entry(secondPosition, older);
  await entry(firstPosition, newer);

  await page.setViewportSize({ width: 390, height: 844 });
  const productId = firstPosition.productId;
  const scope = new URLSearchParams({ kardexProductId: productId, perPage: "20", filterFlag: "commandFilters" });
  await page.goto(`${origin}/dashboard/operaciones/kardex?${scope}`);
  const table = page.getByRole("table", { name: "Kardex", exact: true });
  const sequence = table.getByRole("button", { name: "Secuencia por posición", exact: true });
  const date = table.getByRole("button", { name: "Fecha", exact: true });
  async function waitForOrder(first, second) {
    await page.waitForFunction(([first, second]) => {
      const links = [...document.querySelectorAll('main table[aria-label="Kardex"] a')]
        .map((link) => link.textContent?.trim());
      return links.includes(first) && links.includes(second) && links.indexOf(first) < links.indexOf(second);
    }, [first, second]);
  }
  await waitForOrder(newer, older);
  await sequence.scrollIntoViewIfNeeded();
  await sequence.press("Enter");
  await page.getByRole("menuitemcheckbox", { name: "Descendente", exact: true, checked: true }).waitFor();
  await page.keyboard.press("Escape");

  async function selectOrder(column, id, direction) {
    await column.scrollIntoViewIfNeeded();
    await column.press("Enter");
    await page.getByRole("menuitemcheckbox", { name: direction, exact: true }).press("Enter");
    await page.waitForURL((url) => {
      const sort = JSON.parse(url.searchParams.get("sort") ?? "[]");
      return url.searchParams.get("kardexProductId") === productId && sort.length === 1 &&
        sort[0].id === id && sort[0].desc === (direction === "Descendente");
    });
  }
  await selectOrder(date, "createdAt", "Ascendente");
  await waitForOrder(older, newer);
  await page.getByRole("button", { name: "Exportar", exact: true }).press("Enter");
  const download = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: /Todos los resultados/ }).press("Enter");
  const file = await download;
  let csv = "";
  for await (const chunk of await file.createReadStream()) csv += String(chunk);
  if (file.suggestedFilename() !== "kardex-resultados.csv" || csv.includes("DEMO-AJU-001") ||
      !csv.includes(older) || !csv.includes(newer) || csv.indexOf(older) > csv.indexOf(newer)) {
    throw new Error("El CSV perdió el ámbito del producto o el orden por fecha.");
  }

  await selectOrder(sequence, "sequence", "Ascendente");
  await waitForOrder(newer, older);
  return "Secuencia por posición, fecha, alcance de producto y orden del CSV verificados.";
}
