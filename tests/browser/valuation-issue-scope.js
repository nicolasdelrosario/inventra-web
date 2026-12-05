/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local con referencias inconsistentes y más de veinte posiciones sin valoración.");
  }
  const session = await (await page.request.get(origin + "/api/v1/auth/me")).json();
  if (!session.isDemo) throw new Error("La prueba requiere una demo local.");
  await page.setViewportSize({ width: 320, height: 850 });
  await page.goto(origin + "/dashboard", { waitUntil: "networkidle" });
  const summary = page.getByRole("region", { name: "Valoración interna", exact: true });
  const openReferences = summary.getByRole("link", { name: "Revisar referencias", exact: true });
  const openBalances = summary.getByRole("link", { name: "Revisar costos y saldos", exact: true });
  await openReferences.waitFor();
  const balancesHref = await openBalances.getAttribute("href");
  if (new URL(balancesHref, origin).searchParams.get("motivo") !== "costos-y-saldos") {
    throw new Error("El aviso de costos no enlaza a su motivo.");
  }
  await openReferences.click();
  const references = page.getByRole("list", { name: "Posiciones por revisar · Referencias", exact: true });
  const referenceReason = "Las referencias de esta posición de inventario requieren revisión.";
  await references.getByText(referenceReason, { exact: true }).first().waitFor();
  const referenceRows = await references.getByRole("listitem").allTextContents();
  if (!referenceRows.length || referenceRows.some((row) => !row.includes(referenceReason))) {
    throw new Error("El aviso de referencias trajo posiciones de otro motivo.");
  }
  const filters = page.getByRole("navigation", { name: "Motivos de valoración", exact: true });
  if (await filters.getByRole("link", { name: "Referencias", exact: true }).getAttribute("aria-current") !== "page") {
    throw new Error("El diagnóstico no identifica el motivo activo.");
  }
  await filters.getByRole("link", { name: "Costos y saldos", exact: true }).click();
  const balances = page.getByRole("list", { name: "Posiciones por revisar · Costos y saldos", exact: true });
  await balances.waitFor();
  if (await balances.getByRole("listitem").count() !== 20 || await balances.getByText(referenceReason, { exact: true }).count()) {
    throw new Error("La primera página no se filtró antes de paginar.");
  }
  await page.getByRole("link", { name: "Siguiente", exact: true }).press("Enter");
  await page.waitForURL((url) => url.searchParams.get("motivo") === "costos-y-saldos" && url.searchParams.get("page") === "2");
  await page.getByText("Página 2", { exact: true }).waitFor();
  if (!await balances.evaluate((element) => element === document.activeElement) ||
    await balances.getByText(referenceReason, { exact: true }).count()) {
    throw new Error("La página siguiente perdió el motivo o el foco.");
  }
  await filters.getByRole("link", { name: "Todos los motivos", exact: true }).click();
  await page.waitForURL((url) => !url.searchParams.has("motivo") && !url.searchParams.has("page"));
  await page.getByRole("list", { name: "Posiciones por revisar", exact: true }).waitFor();
  if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) {
    throw new Error("El diagnóstico desborda la pantalla móvil.");
  }
  return "Enlaces del resumen, motivo activo, paginación, foco y retorno a todos los motivos verificados.";
}
