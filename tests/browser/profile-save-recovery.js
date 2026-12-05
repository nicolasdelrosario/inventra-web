/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre la aplicación local con una cuenta sintética.");
  }
  const session = await page.request.get(origin + "/api/v1/auth/me");
  if (!session.ok()) throw new Error("Hace falta una sesión local.");
  const { isDemo } = await session.json();
  await page.setViewportSize({ width: 320, height: 820 });
  await page.goto(origin + "/dashboard/mi-cuenta");
  const save = page.getByRole("button", { name: "Guardar cambios", exact: true });
  if (isDemo) {
    await page.getByText("Los datos de cuenta de la demo son de solo lectura.", { exact: true }).waitFor();
    for (const label of ["Nombre", "Apellido paterno", "Apellido materno", "Correo electrónico"]) {
      if (!await page.getByLabel(label, { exact: true }).evaluate((input) => input.readOnly)) {
        throw new Error("El perfil de demo permite editar " + label);
      }
    }
    if (await save.count()) throw new Error("La vista de demo ofrece guardar el perfil.");
    return "Datos de demo en solo lectura.";
  }

  const endpoint = origin + "/api/v1/account/me";
  const response = await page.request.get(endpoint);
  if (!response.ok()) throw new Error("No se pudo leer el perfil sintético.");
  const { email, ...original } = await response.json();
  if (!email.endsWith("@example.test")) throw new Error("La prueba requiere una cuenta sintética.");
  const form = page.locator("form").filter({ has: save });
  const name = form.getByLabel("Nombre", { exact: true });
  const surname = form.getByLabel("Apellido paterno", { exact: true });
  const draftName = "Perfil " + Date.now();
  const drafts = [];
  let saved = false;
  const simulate = (route) => {
    if (route.request().method() !== "PATCH") return route.continue();
    drafts.push(route.request().postDataJSON());
    if (drafts.length === 1) {
      return route.fulfill({ status: 503, json: { message: "Perfil temporalmente no disponible." } });
    }
    return drafts.length === 2 ? route.abort("failed") : route.continue();
  };
  await page.route(endpoint, simulate);
  try {
    await name.fill("");
    await save.press("Enter");
    const invalid = form.getByRole("alert").filter({ hasText: "El nombre es obligatorio" });
    await invalid.waitFor();
    if (await name.getAttribute("aria-describedby") !== await invalid.getAttribute("id") || drafts.length !== 0) {
      throw new Error("El error de validación no se asoció con el campo o se envió el formulario inválido.");
    }
    await name.fill(draftName);
    await surname.fill("Apellido de prueba");
    for (const message of ["Perfil temporalmente no disponible.", "No se pudo confirmar el guardado."]) {
      await save.press("Enter");
      const error = form.getByRole("alert").filter({ hasText: message });
      await error.waitFor();
      await page.waitForFunction((text) => document.activeElement?.textContent.includes(text), message);
      if (await name.inputValue() !== draftName || await surname.inputValue() !== "Apellido de prueba") {
        throw new Error("El fallo de guardado borró los cambios.");
      }
      await page.keyboard.press("Tab");
      if (!await save.evaluate((button) => document.activeElement === button)) {
        throw new Error("No se pudo volver al botón de guardado con el teclado.");
      }
    }
    const completed = page.waitForResponse((entry) => entry.url() === endpoint && entry.request().method() === "PATCH");
    await save.press("Enter");
    saved = (await completed).ok();
    const current = await (await page.request.get(endpoint)).json();
    if (!saved || drafts.length !== 3 || current.name !== draftName ||
      current.paternalLastName !== "Apellido de prueba" || current.email !== email) {
      throw new Error("El reintento no guardó el perfil de la cuenta.");
    }
    await form.getByRole("alert").waitFor({ state: "hidden" });
    if (!await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)) {
      throw new Error("El formulario desborda a 320 px.");
    }
  } finally {
    await page.unroute(endpoint, simulate);
    if (saved && !(await page.request.patch(endpoint, { data: original })).ok()) {
      throw new Error("No se pudo restaurar el perfil sintético.");
    }
  }
  return "Validación asociada, borrador y foco conservados, reintento guardado.";
}
