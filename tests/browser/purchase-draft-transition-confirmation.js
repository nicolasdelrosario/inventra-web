/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(base.hostname)) throw new Error("Abre una demo local nueva.");
  const api = new URL("/api/v1/", base).href;
  const header = "x-inventra-purchase-order-transition";
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  async function request(path, options) {
    const response = await page.request.fetch(api + path, options);
    assert(response.ok(), path + " devolvió " + response.status());
    return response.json();
  }
  assert((await request("auth/me")).isDemo, "La prueba requiere una demo local nueva.");
  const seed = (await request("purchase-orders")).find(({ status }) => status === "draft");
  const { supplierId, warehouseId, items: [{ productId, variantId }] } = await request("purchase-orders/" + seed.id);
  const draft = {
    supplierId, warehouseId, notes: "Entrega de prueba",
    items: [{ productId, variantId, unitCostCents: 800, orderedQuantity: 2 }],
  };
  await page.setViewportSize({ width: 320, height: 850 });

  const cases = [
    { action: "send", method: "POST", status: 200, saved: "sent", badge: "Enviado",
      trigger: "Registrar envío", confirm: "Confirmar envío", success: "Envío registrado", notice: "No se pudo confirmar el envío." },
    { action: "cancel", method: "DELETE", status: 204, saved: "cancelled", badge: "Cancelado",
      trigger: "Cancelar borrador", confirm: "Confirmar cancelación", success: "Borrador cancelado", notice: "No se pudo confirmar la cancelación." },
  ];
  for (const scenario of cases) {
    const { id, updatedAt } = await request("purchase-orders", { method: "POST", data: draft });
    const resource = "purchase-orders/" + id;
    const destination = "/dashboard/operaciones/ordenes/" + id + "?status=draft&page=2";
    const sending = scenario.action === "send";
    const endpoint = api + resource + (sending ? "/send" : "");
    const matches = url => url.origin + url.pathname === endpoint;
    const trigger = page.getByRole("button", { name: scenario.trigger, exact: true });
    const confirm = page.getByRole("button", { name: scenario.confirm, exact: true });
    const alert = page.getByRole("alert").filter({ hasText: scenario.notice });
    const success = page.getByText(scenario.success, { exact: true });
    const confirmation = id + ":" + scenario.action + ":" + updatedAt;
    async function submit() {
      await trigger.and(page.locator(":enabled")).waitFor();
      await trigger.press("Enter");
      await confirm.press("Enter");
    }
    let attempts = 0;
    const intercept = async route => {
      if (route.request().method() !== scenario.method) return route.continue();
      attempts++;
      if (attempts === 1) {
        return sending
          ? route.fulfill({ status: 200, json: { id, status: "sent" } })
          : route.fulfill({ status: 204, headers: { [header]: id + ":send:" + updatedAt } });
      }
      if (attempts === 2) return route.fulfill({ status: 202, headers: { [header]: confirmation } });
      const response = await route.fetch();
      assert(response.status() === scenario.status && response.headers()[header] === confirmation,
        "La API no confirmó la transición guardada.");
      return sending ? route.fulfill({ response }) : route.abort("failed");
    };

    await page.goto(new URL(destination, base).href);
    await page.route(matches, intercept);
    try {
      for (let attempt = 1; attempt <= 2; attempt++) {
        await submit();
        await page.locator('[data-slot="alert-dialog-content"]').waitFor({ state: "detached" });
        await alert.and(page.locator(":focus")).waitFor();
        await trigger.and(page.locator(":enabled")).waitFor();
        const unchanged = await request(resource);
        assert(unchanged.status === "draft" && unchanged.updatedAt === updatedAt && unchanged.notes === draft.notes,
          "Una respuesta indeterminada cambió la orden.");
        assert(attempts === attempt && await success.count() === 0, "Se anunció un éxito o se reintentó sin confirmación.");
      }
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        "El aviso de recuperación desborda a 320 px.");
      await trigger.press("Enter");
      await confirm.press("Escape");
      await trigger.and(page.locator(":focus")).waitFor();
      assert(attempts === 2, "Volver envió otra transición.");
      await submit();
      await page.getByRole("status").filter({ hasText: scenario.badge }).waitFor();
      const result = await request(resource);
      assert(result.status === scenario.saved && result.updatedAt !== updatedAt &&
        result.items[0].orderedQuantity === 2 && await trigger.count() === 0 &&
        attempts === 3 && new URL(page.url()).search === "?status=draft&page=2",
        "El detalle no se actualizó a la orden confirmada.");
      if (sending) await success.waitFor();
      else assert(await success.count() === 0, "Se anunció una confirmación perdida.");
      const stale = await page.request.fetch(endpoint, sending
        ? { method: "POST", data: { expectedUpdatedAt: updatedAt } }
        : { method: "DELETE", params: { expectedUpdatedAt: updatedAt } });
      assert(stale.status() === 409 && !stale.headers()[header], "Una revisión anterior recibió confirmación.");
    } finally {
      await page.unroute(matches, intercept);
    }
  }
  return "Envío y cancelación verificados con respuestas válidas, inválidas y perdidas a 320 px.";
}
