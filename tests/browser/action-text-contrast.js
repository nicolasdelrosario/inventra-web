/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const { hostname, origin } = new URL(page.url());
  if (!["127.0.0.1", "localhost"].includes(hostname)) throw new Error("Abre una demo local de Inventra");
  const response = await page.request.get(`${origin}/api/v1/purchase-orders`);
  const orders = response.ok() ? await response.json() : [];
  const draft = orders.find(order => order.status === "draft");
  if (!draft) throw new Error("La demo necesita un borrador de compra");

  const measurements = {};
  async function checkContrast(locator, label) {
    const ratio = await locator.evaluate(async node => {
      await Promise.allSettled(node.getAnimations().map(animation => animation.finished));
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      const backgrounds = [];
      for (let element = node; element; element = element.parentElement) {
        backgrounds.unshift(getComputedStyle(element).backgroundColor);
      }
      const paint = color => {
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
      };
      const luminance = () => {
        const [red, green, blue] = [...context.getImageData(0, 0, 1, 1).data].slice(0, 3)
          .map(channel => channel / 255)
          .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
        return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
      };
      paint("#fff");
      backgrounds.forEach(paint);
      const background = luminance();
      paint(getComputedStyle(node).color);
      const foreground = luminance();
      return (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
    });
    if (ratio < 4.5) throw new Error(`${label} tiene un contraste de ${ratio.toFixed(2)}:1`);
    return Number(ratio.toFixed(2));
  }

  for (const colorScheme of ["dark", "light"]) {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.setViewportSize({ width: colorScheme === "dark" ? 320 : 1366, height: 900 });
    await page.goto(`${origin}/dashboard/operaciones/ordenes/${draft.id}`);
    await page.locator(`html.${colorScheme}`).waitFor({ state: "attached" });
    const back = page.locator("main").getByRole("link", { name: "Órdenes de compra", exact: true }).last();
    const supplier = page.getByRole("link", { name: "Proveedor Andino", exact: true });
    const send = page.getByRole("button", { name: "Registrar envío", exact: true });
    const label = action => `${action} en modo ${colorScheme}`;
    const result = {
      back: await checkContrast(back, label("Regreso a órdenes")),
      supplier: await checkContrast(supplier, label("Proveedor")),
      send: await checkContrast(send, label("Botón primario")),
    };
    await back.hover();
    result.hover = await checkContrast(back, label("Regreso con puntero"));
    await page.keyboard.press("Tab");
    await back.focus();
    result.focus = await checkContrast(back, label("Regreso con foco"));
    if (!(await back.evaluate(node => node.matches(":focus-visible") && getComputedStyle(node).boxShadow !== "none"))) {
      throw new Error("El regreso perdió el foco visible");
    }
    await page.keyboard.press("Enter");
    await page.waitForURL(new URL("/dashboard/operaciones/ordenes", origin).href);

    await page.goto(`${origin}/dashboard/operaciones/kardex`);
    const movement = page.getByRole("table").getByRole("link", { name: /^Ver movimiento/ }).first();
    result.kardex = await checkContrast(movement, label("Referencia del Kardex"));

    await page.goto(`${origin}/dashboard/auditoria`);
    const details = page.locator("main summary").filter({ hasText: "Ver detalles" }).first();
    result.audit = await checkContrast(details, label("Detalle de auditoría"));

    measurements[colorScheme] = result;
  }

  const publicPage = await page.context().browser().newPage();
  try {
    for (const colorScheme of ["dark", "light"]) {
      await publicPage.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await publicPage.goto(origin);
      await publicPage.locator(`html.${colorScheme}`).waitFor({ state: "attached" });
      const contact = publicPage.getByRole("link", { name: "Contacta por WhatsApp", exact: true });
      const signIn = publicPage.getByRole("link", { name: "Iniciar sesión", exact: true })
        .and(publicPage.locator("[data-variant=default]")).first();
      const result = measurements[colorScheme];
      result.contact = await checkContrast(contact, `Contacto de portada en modo ${colorScheme}`);
      await signIn.hover();
      result.ctaHover = await checkContrast(signIn, `Acceso de portada con puntero en modo ${colorScheme}`);
      await publicPage.goto(`${origin}/iniciar-sesion`);
      const forgot = publicPage.getByRole("link", { name: "¿Olvidaste tu contraseña?", exact: true });
      result.recovery = await checkContrast(forgot, `Recuperación de contraseña en modo ${colorScheme}`);
    }
  } finally {
    await publicPage.close();
  }
  return measurements;
}
