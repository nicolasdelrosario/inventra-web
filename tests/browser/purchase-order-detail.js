/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const address = new URL(page.url());
  const orderId = address.pathname.match(/\/ordenes\/([0-9a-f-]{36})$/)?.[1];
  if (!orderId || !["127.0.0.1", "localhost"].includes(address.hostname)) {
    throw new Error("Abre el detalle de una orden de compra local");
  }

  const response = await page.request.get(`${address.origin}/api/v1/purchase-orders/${orderId}`);
  if (!response.ok()) throw new Error(`No se pudo consultar la orden (${response.status()})`);
  const { items } = await response.json();
  const money = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });
  const table = page.getByRole("table").filter({
    has: page.getByRole("columnheader", { name: "Costo unitario", exact: true }),
  });

  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await table.waitFor();
    const scrolls = await table.evaluate(node => {
      const container = node.parentElement.getBoundingClientRect();
      return node.scrollWidth > container.width + 1 || document.documentElement.scrollWidth > innerWidth + 1;
    });
    if (scrolls) throw new Error(`El detalle requiere desplazamiento horizontal a ${width}px`);

    for (const item of items) {
      const row = table.getByRole("row").filter({ hasText: item.variantSku ?? item.productName });
      await row.getByRole("rowheader").getByText(item.productName, { exact: true }).waitFor();
      const cells = row.getByRole("cell");
      const expected = [String(item.orderedQuantity), String(item.receivedQuantity), money.format(item.unitCostCents / 100)];
      for (const [index, value] of expected.entries()) {
        if ((await cells.nth(index).innerText()).split("\n").at(-1) !== value) {
          throw new Error(`Una partida no muestra el valor esperado a ${width}px`);
        }
      }
      const boxes = await cells.evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().top));
      if (width > 320 && new Set(boxes).size !== 1) throw new Error("Las columnas de escritorio no están alineadas");
    }
  }
  return "Identificación, cantidades y costos verificados a 320 y 1440 px";
}
