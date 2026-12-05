/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const link = new URL(page.url());
  const token = link.searchParams.get("token");
  if (!["127.0.0.1", "localhost"].includes(link.hostname) || link.pathname !== "/aceptar-invitacion" || !token) {
    throw new Error("Abre el enlace local de aceptación de prueba.");
  }
  const title = "Espacio de aceptación de prueba";
  const invitee = "gestor-listado-invitaciones@example.test";
  const api = link.origin + "/api/v1/";
  const endpoint = api + "invitations/" + encodeURIComponent(token);
  const metadata = await page.request.get(endpoint);
  const invitation = await metadata.json();
  if (!metadata.ok() || invitation.companyName !== title || invitation.email !== invitee) {
    throw new Error("La prueba requiere la invitación sintética de una cuenta existente.");
  }
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  let checks = 0;
  const verify = async route => {
    checks++;
    if (checks === 1) return route.fulfill({status:503});
    await pending;
    return route.continue();
  };

  await page.setViewportSize({width:320,height:820});
  await page.route(endpoint, verify);
  const wrongAccount = page.getByRole("heading", {name:"Usa el correo invitado", exact:true});
  try {
    await page.reload();
    await page.getByRole("heading", {name:"No se pudo verificar la invitación", exact:true}).waitFor();
    await page.getByRole("button", {name:"Reintentar", exact:true}).press("Enter");
    const busy = page.getByRole("button", {name:"Verificando…", exact:true});
    await busy.waitFor();
    assert(await busy.getAttribute("aria-disabled") === "true" &&
      await busy.evaluate(button => button === document.activeElement), "La verificación perdió el foco durante el reintento.");
    await busy.press("Enter");
    release();
    await wrongAccount.waitFor();
    await page.waitForFunction(() => document.activeElement?.textContent === "Usa el correo invitado");
    assert(checks === 2, "Se duplicó el reintento de verificación.");
  } finally {
    release();
    await page.unroute(endpoint, verify);
  }

  await page.getByRole("button", {name:"Cambiar de cuenta", exact:true}).press("Enter");
  await page.getByRole("heading", {name:`Invitación a ${title}`, exact:true}).waitFor();
  const signIn = page.getByRole("link", {name:"Iniciar sesión", exact:true});
  const back = new URL(await signIn.getAttribute("href"), link.origin).searchParams.get("returnTo");
  assert(back === link.pathname + link.search, "El cambio de cuenta perdió el enlace.");
  await signIn.press("Enter");
  await page.waitForURL(url => url.pathname === "/iniciar-sesion" && url.searchParams.get("returnTo") === back);
  await page.getByLabel("Correo electrónico", {exact:true}).fill(invitee);
  await page.getByLabel("Contraseña", {exact:true}).fill("Fixture-only-invitations-2026");
  await page.getByRole("button", {name:"Iniciar sesión", exact:true}).press("Enter");
  await page.waitForURL(url => url.href === link.href);
  await page.getByRole("heading", {name:`Únete a ${title}`, exact:true}).waitFor();

  const acceptEndpoint = endpoint + "/accept";
  const failAccept = route => route.fulfill({status:503, body:"Temporary fixture failure"});
  const accept = page.getByRole("button", {name:"Aceptar invitación", exact:true});
  await page.route(acceptEndpoint, failAccept);
  try {
    await accept.press("Enter");
    const error = page.getByRole("alert").filter({hasText:"No se pudo aceptar la invitación"});
    await error.waitFor();
    assert(await accept.getAttribute("aria-describedby") === await error.getAttribute("id") &&
      await accept.evaluate(button => button === document.activeElement), "El fallo no conservó la acción de reintento.");
  } finally {
    await page.unroute(acceptEndpoint, failAccept);
  }
  await accept.press("Enter");
  await page.waitForURL(url => url.pathname === "/seleccionar-empresa");
  const companies = await (await page.request.get(api + "auth/my-companies")).json();
  assert(companies.some(company => company.companyName === title && company.role === "viewer"),
    "La invitación no creó la membresía esperada.");
  return "Verificación recuperada, retorno desde el inicio de sesión y aceptación con la cuenta invitada verificados.";
}
