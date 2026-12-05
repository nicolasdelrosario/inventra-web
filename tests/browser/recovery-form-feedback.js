/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una instancia local para probar los formularios de recuperación.");
  }
  await page.setViewportSize({ width: 320, height: 820 });
  let release;
  const held = new Promise(resolve => { release = resolve; });
  let attempts = 0;
  const resetEndpoint = origin + "/restablecer-contrasena/submit";
  const resetHandler = async (route) => {
    attempts++;
    if (attempts === 1) {
      await held;
      return route.fulfill({ status: 503 });
    }
    if (attempts === 2) return route.fulfill({ status: 422 });
    if (attempts === 3) return route.fulfill({ contentType: "text/html", body: "<p>Respuesta inesperada</p>" });
    return route.fulfill({ json: { code: "PASSWORD_UPDATED", message: "Contraseña actualizada." } });
  };
  await page.route(resetEndpoint, resetHandler);
  try {
    await page.goto(origin + "/restablecer-contrasena?recovery=1", { waitUntil: "networkidle" });
    const input = page.getByLabel("Nueva contraseña", { exact: true });
    const form = page.locator("form").filter({ has: input });
    const submit = form.getByRole("button", { name: "Restablecer contraseña", exact: true });
    const busy = form.getByRole("button", { name: "Actualizando…", exact: true });
    const message = form.getByRole("status");
    const unavailable = "No se pudo completar la solicitud. Inténtalo de nuevo.";
    await input.fill("Clave de prueba no reutilizable");
    await submit.press("Enter");
    await busy.waitFor();
    const retainedFocus = await busy.isDisabled() && await busy.evaluate(button => button === document.activeElement);
    await page.keyboard.press("Enter");
    const response = page.waitForResponse(result => result.url() === resetEndpoint);
    release();
    await response;
    if (!retainedFocus) throw new Error("El botón perdió el foco durante el restablecimiento.");
    await message.filter({ hasText: unavailable }).waitFor();
    if (attempts !== 1 || !await input.inputValue()) throw new Error("Se repitió el envío o se perdió el valor.");
    await submit.press("Enter");
    await message.filter({ hasText: "Ingresa una contraseña de al menos 6 caracteres." }).waitFor();
    if (await input.getAttribute("aria-invalid") !== "true") throw new Error("El error no identifica el campo de contraseña.");
    await input.fill("Otra clave sintética");
    await submit.press("Enter");
    await message.filter({ hasText: unavailable }).waitFor();
    if (!new URL(page.url()).searchParams.has("recovery")) throw new Error("La respuesta inesperada cerró el formulario.");
    await submit.press("Enter");
    await message.filter({ hasText: "Contraseña actualizada. Ya puedes iniciar sesión." }).waitFor();
    if (await input.inputValue() || !await submit.isDisabled() || new URL(page.url()).search) {
      throw new Error("La confirmación dejó la contraseña o un envío adicional disponibles.");
    }
  } finally {
    release();
    await page.unroute(resetEndpoint, resetHandler);
  }

  let releaseEmail;
  const heldEmail = new Promise(resolve => { releaseEmail = resolve; });
  const emailEndpoint = origin + "/api/v1/auth/forgot-password";
  let emailRequests = 0;
  const emailHandler = async (route) => {
    emailRequests++;
    await heldEmail;
    return route.fulfill({ json: { message: "Si corresponde, recibirás un enlace de recuperación" } });
  };
  await page.route(emailEndpoint, emailHandler);
  try {
    await page.goto(origin + "/olvide-contrasena", { waitUntil: "networkidle" });
    await page.getByLabel("Correo electrónico", { exact: true }).fill("fixture-reset@example.test");
    await page.getByRole("button", { name: "Enviar enlace", exact: true }).press("Enter");
    const sending = page.getByRole("button", { name: "Enviando…", exact: true });
    await sending.waitFor();
    if (!await sending.isDisabled() || !await sending.evaluate(button => button === document.activeElement)) {
      throw new Error("La solicitud de correo perdió el foco.");
    }
    await page.keyboard.press("Enter");
    releaseEmail();
    await page.getByText("Si corresponde, recibirás un enlace de recuperación.", { exact: true }).waitFor();
    if (emailRequests !== 1) throw new Error("Se repitió la solicitud de correo.");
  } finally {
    releaseEmail();
    await page.unroute(emailEndpoint, emailHandler);
  }
  return "Foco, reintentos y confirmación del restablecimiento verificados.";
}
