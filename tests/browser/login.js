/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const base = new URL(page.url());
  if (!['127.0.0.1', 'localhost'].includes(base.hostname)) {
    throw new Error('Usa una instancia local de Inventra');
  }

  await page.context().clearCookies();
  const loginUrl = new URL('/iniciar-sesion', base.origin).href;
  const nextAssets = '**/_next/static/**';
  await page.route(nextAssets, (route) => route.request().resourceType() === 'script' ? route.abort() : route.continue());
  await page.goto(loginUrl);

  const submit = page.getByRole('button', { name: 'Iniciar sesión', exact: true });
  const email = page.getByLabel('Correo electrónico');
  const password = page.getByLabel('Contraseña', { exact: true });
  if (await page.locator('#login-form').getAttribute('method') !== 'post' || !(await submit.isDisabled())) {
    throw new Error('El HTML permite enviar el formulario antes de la hidratación');
  }

  await email.fill('usuario@example.invalid');
  await password.fill('contraseña-ficticia');
  await password.press('Enter');
  if (page.url() !== loginUrl) throw new Error('El envío previo a la hidratación cambió la URL');

  await page.unroute(nextAssets);
  await page.reload();
  const apiLogin = '**/api/v1/auth/login';
  const message = 'Credenciales inválidas';
  const methods = [];
  await page.route(apiLogin, (route) => {
    methods.push(route.request().method());
    return route.fulfill({ status: 400, json: { message } });
  });
  try {
    await email.fill('usuario@example.invalid');
    await password.fill('contraseña-ficticia');
    await submit.click();
    await page.getByRole('alert').filter({ hasText: message }).waitFor();
    await password.fill('otro-valor-ficticio');
    const retry = page.waitForResponse((response) => response.url().endsWith('/api/v1/auth/login'));
    await submit.click();
    await retry;
    if (methods.length !== 2 || methods.some((method) => method !== 'POST') || page.url() !== loginUrl) {
      throw new Error('El inicio de sesión y el reintento deben enviarse por POST');
    }
  } finally {
    await page.unroute(apiLogin);
  }
  return 'Envío y reintento de inicio de sesión verificados';
}
