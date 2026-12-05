/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una compilación local sin NEXT_PUBLIC_VERCEL_ENV.");
  }
  const requests = [];
  await page.route("**/_vercel/**", async (route) => {
    requests.push(new URL(route.request().url()).pathname);
    await route.abort();
  });
  await page.goto(origin, { waitUntil: "networkidle" });
  if (requests.length) throw new Error("La aplicación solicitó telemetría local: " + requests.join(", "));
  return "La compilación local no solicita endpoints de Vercel.";
}
