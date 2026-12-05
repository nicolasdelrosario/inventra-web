/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const entry = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(entry.hostname) || entry.pathname !== "/crear-empresa") {
    throw new Error("Abre el alta local con una cuenta sintética sin empresas.");
  }
  const scenario = entry.searchParams.get("escenario");
  const reload = scenario === "recarga";
  const lostResponse = scenario === "respuesta-perdida";
  const api = entry.origin + "/api/v1/";
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const getCompanies = async () => {
    const response = await page.request.get(api + "auth/my-companies");
    assert(response.ok(), "No se pudieron consultar las empresas de prueba.");
    return response.json();
  };
  assert((await getCompanies()).length === 0, "La cuenta sintética debe empezar sin empresas.");
  const companyName = "Empresa guardada durante un fallo de activación";
  let creationAttempts = 0;
  let activationAttempts = 0;
  let releaseActivation;
  const activationPending = new Promise(resolve => { releaseActivation = resolve; });
  const creationEndpoint = api + "companies/onboarding";
  const activationEndpoint = api + "auth/switch-company";
  const create = async route => {
    creationAttempts++;
    if (creationAttempts === 1) {
      if (lostResponse) {
        const response = await route.fetch();
        assert(response.status() === 201, "El servicio no guardó la empresa de prueba.");
        return route.abort("failed");
      }
      return route.fulfill({ status: 400, json: { message: "Los datos requieren una corrección." } });
    }
    return route.continue();
  };
  const activate = async route => {
    activationAttempts++;
    if (!lostResponse && activationAttempts === 1) {
      return route.fulfill({ status: 503, json: { message: "La activación está temporalmente indisponible." } });
    }
    if (!reload && !lostResponse) await activationPending;
    return route.continue();
  };
  const selectCompany = async () => {
    await page.waitForURL(url => url.pathname === "/seleccionar-empresa");
    await page.getByRole("button", { name: new RegExp(companyName) }).press("Enter");
  };
  await page.setViewportSize({ width: 320, height: 820 });
  await page.route(creationEndpoint, create);
  await page.route(activationEndpoint, activate);

  try {
    const name = page.getByLabel("Nombre", { exact: true });
    const country = page.getByLabel("País", { exact: true });
    const submit = page.getByRole("button", { name: "Crear", exact: true });
    await name.fill(companyName);
    await country.fill("PE");
    await submit.press("Enter");
    if (lostResponse) {
      await page.getByRole("alert").filter({ hasText: "No se pudo confirmar la creación." }).waitFor();
      assert(await name.inputValue() === companyName && await country.inputValue() === "PE", "La desconexión borró el formulario.");
      const [created, ...others] = await getCompanies();
      assert(created?.companyName === companyName && others.length === 0 && activationAttempts === 0, "La primera solicitud debe guardar solo una empresa.");
      await submit.press("Enter");
      await selectCompany();
      await page.getByRole("heading", { name: "Resumen", exact: true }).waitFor();
      const session = await page.request.get(api + "auth/me");
      assert(session.ok() && (await session.json()).companyId === created.companyId, "El reintento no recuperó la empresa guardada.");
      assert(creationAttempts === 2 && activationAttempts === 1 && (await getCompanies()).length === 1, "La recuperación repitió el alta.");
      return;
    }

    await page.getByRole("alert").filter({ hasText: "Los datos requieren una corrección." }).waitFor();
    assert(await name.inputValue() === companyName && await country.inputValue() === "PE", "El rechazo del alta borró el formulario.");
    assert((await getCompanies()).length === 0 && activationAttempts === 0, "Se activó una empresa antes de guardarla.");

    await submit.press("Enter");
    const saved = page.getByRole("heading", { name: "Empresa creada", exact: true });
    await saved.waitFor();
    await page.getByText(companyName, { exact: true }).waitFor();
    await page.getByRole("alert").filter({ hasText: "La activación está temporalmente indisponible." }).waitFor();
    await page.waitForFunction(() => document.activeElement?.textContent === "Empresa creada");
    assert(await submit.count() === 0, "Se puede repetir el alta confirmada.");
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "La confirmación desborda a 320 px.");
    const [company, ...others] = await getCompanies();
    assert(company?.companyName === companyName && others.length === 0, "Se esperaba una única empresa guardada.");

    if (reload) {
      await page.reload();
      await selectCompany();
    } else {
      const retry = page.getByRole("button", { name: "Reintentar activación", exact: true });
      const selector = page.getByRole("link", { name: "Ir a mis empresas", exact: true });
      assert(await selector.getAttribute("href") === "/seleccionar-empresa", "Falta el acceso al selector.");
      await retry.press("Enter");
      const busy = page.getByRole("button", { name: "Activando…", exact: true });
      await busy.waitFor();
      assert(await busy.getAttribute("aria-disabled") === "true" &&
        await busy.evaluate(button => button === document.activeElement), "La activación perdió el foco mientras esperaba.");
      await busy.press("Enter");
      releaseActivation();
    }

    await page.getByRole("heading", { name: "Resumen", exact: true }).waitFor();
    const sessionResponse = await page.request.get(api + "auth/me");
    assert(sessionResponse.ok() && (await sessionResponse.json()).companyId === company.companyId, "El Resumen abrió en otra empresa.");
    assert(creationAttempts === 2 && activationAttempts === 2 && (await getCompanies()).length === 1, "Se repitió una solicitud de alta o de activación.");
  } finally {
    releaseActivation();
    await page.unroute(creationEndpoint, create);
    await page.unroute(activationEndpoint, activate);
  }
}
