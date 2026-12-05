/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) throw new Error("Abre el servidor local de prueba.");
  const api = origin + "/api/v1/";
  const [sessionResponse, companiesResponse] = await Promise.all([
    page.request.get(api + "auth/me"), page.request.get(api + "auth/my-companies"),
  ]);
  const session = await sessionResponse.json();
  const companies = await companiesResponse.json();
  if (!sessionResponse.ok() || !companiesResponse.ok() || session.role !== "admin" ||
      !companies.some(company => company.companyId === session.companyId && company.companyName === "Invitaciones de prueba")) {
    throw new Error("La prueba requiere la empresa de invitaciones con SMTP local.");
  }
  const assert = (condition, message) => { if (!condition) throw new Error(message); };
  const url = origin + "/dashboard/configuracion/usuarios";
  await page.setViewportSize({width:320,height:820});
  await page.goto(url);
  await page.getByRole("table", {name:"Miembros", exact:true}).waitFor();
  await page.getByRole("link", {name:"Invitaciones", exact:true}).press("Enter");
  const list = page.getByRole("region", {name:"Invitaciones", exact:true});
  for (const [slug, status] of [["pendiente", "Pendiente"], ["vencida", "Vencida"], ["aceptada", "Aceptada"], ["anulada", "Anulada"]]) {
    const row = list.getByRole("listitem").filter({hasText:`${slug}-estado@example.test`});
    await row.getByText(status, {exact:true}).waitFor();
    assert(await row.locator("time").getAttribute("datetime"), "Falta la fecha del estado.");
  }
  assert(!await list.getByText("empresa-ajena@example.test", {exact:true}).count(), "Se incluyó otra empresa.");
  await list.getByRole("link", {name:"Siguiente", exact:true}).press("Enter");
  await page.waitForURL(next => next.searchParams.get("view") === "invitations" && next.searchParams.get("page") === "2");
  await list.getByText("Página 2", {exact:true}).waitFor();

  await page.getByRole("button", {name:"Invitar trabajador", exact:true}).press("Enter");
  const sheet = page.getByRole("dialog", {name:"Invitar trabajador", exact:true});
  const email = `reintento-${Date.now()}@example.test`;
  const emailField = sheet.getByRole("textbox", {name:"Correo electrónico", exact:true});
  await emailField.fill(email);
  const role = sheet.getByRole("combobox", {name:"Rol", exact:true});
  await role.press("Enter");
  await page.getByRole("option", {name:"Empleado", exact:true}).press("Enter");
  const send = sheet.getByRole("button", {name:"Enviar invitación", exact:true});
  const endpoint = api + "invitations";
  let release;
  const wait = new Promise(resolve => { release = resolve; });
  let requests = 0;
  const hold = async route => {
    requests++;
    await wait;
    await route.continue();
  };
  await page.route(endpoint, hold);
  try {
    await send.press("Enter");
    const sending = sheet.getByRole("button", {name:"Enviando…", exact:true});
    await sending.waitFor();
    assert(await sending.getAttribute("aria-disabled") === "true" &&
      await sending.evaluate(button => button === document.activeElement), "El envío perdió el foco en espera.");
    await sending.press("Enter");
    release();
    const failed = sheet.getByRole("alert").filter({hasText:"No se pudo enviar el correo de invitación"});
    await failed.waitFor();
    assert(requests === 1 && await emailField.inputValue() === email && await role.innerText() === "Empleado" &&
      await send.getAttribute("aria-describedby") === await failed.getAttribute("id"), "El fallo perdió el borrador o repitió el envío.");
  } finally {
    release();
    await page.unroute(endpoint, hold);
  }

  await send.press("Enter");
  await sheet.waitFor({state:"hidden"});
  await page.waitForURL(next => next.searchParams.get("view") === "invitations" && !next.searchParams.has("page"));
  const matching = list.getByRole("listitem").filter({hasText:email});
  await matching.getByText("Pendiente", {exact:true}).waitFor();
  assert(await matching.filter({hasText:"Pendiente"}).getByText("Empleado", {exact:true}).isVisible(), "El reintento cambió el rol.");
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "La vista desborda a 320 px.");
  return "Estados, paginación, foco y envío recuperado con SMTP local verificados.";
}
