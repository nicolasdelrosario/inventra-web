/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local con dos responsables homónimos.");
  }
  const api = origin + "/api/v1";
  const session = await (await page.request.get(api + "/auth/me")).json();
  if (!session.isDemo) throw new Error("La prueba requiere una demo.");
  const members = await (await page.request.get(api + "/memberships")).json();
  const people = ["a", "b"].map((suffix) => members.find(({ email }) =>
    email === `responsable-${suffix}-${session.companyId}@test.invalid`));
  if (people.some((person) => !person)) throw new Error("Faltan Alex Pérez Vega A y B en la demo.");
  const [first, second] = people;
  const label = (member) => "Alex Pérez Vega · " + member.email;

  const cases = [
    { path: "/dashboard/almacenes/mis-almacenes", key: "name", query: "Depósito homónimo", a: "Depósito homónimo A", b: "Depósito homónimo B" },
    { path: "/dashboard/operaciones/movimientos", key: "type", query: "entry", a: "Referencia homónima A", b: "Referencia homónima B" },
  ];
  await page.setViewportSize({ width: 320, height: 850 });
  for (const { path, key, query, a, b } of cases) {
    const url = new URL(path, origin);
    url.searchParams.set(key, query);
    await page.goto(url.href);
    const firstRow = page.getByRole("cell", { name: a, exact: true });
    const secondRow = page.getByRole("cell", { name: b, exact: true });
    await firstRow.waitFor();
    await secondRow.waitFor();

    await page.getByRole("button", { name: "Filtros 1", exact: true }).press("Enter");
    await page.getByRole("button", { name: "Responsable", exact: true })
      .and(page.locator('button[aria-haspopup="dialog"]')).press("Enter");
    const search = page.getByPlaceholder("Responsable", { exact: true });
    const firstOption = page.getByRole("option", { name: label(first), exact: true });
    const secondOption = page.getByRole("option", { name: label(second), exact: true });
    await search.fill("Alex Pérez");
    await firstOption.waitFor();
    await secondOption.waitFor();
    if (await firstOption.getAttribute("data-value") !== first.id ||
      await secondOption.getAttribute("data-value") !== second.id) {
      throw new Error("Los responsables homónimos comparten su valor de filtro.");
    }
    await search.fill(second.email);
    await firstOption.waitFor({ state: "hidden" });
    await secondOption.waitFor();
    await search.press("Enter");
    await page.waitForURL((current) => current.searchParams.get("responsibleUserId") === second.id);
    await firstRow.waitFor({ state: "hidden" });
    await secondRow.waitFor();
    if (new URL(page.url()).searchParams.get(key) !== query) {
      throw new Error("La selección de responsable retiró un filtro vigente.");
    }
  }
  return "Los homónimos se distinguen y se pueden filtrar por correo con teclado en Almacenes y Movimientos.";
}
