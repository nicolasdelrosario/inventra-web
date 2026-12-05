/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) {
    throw new Error("Abre una demo local para verificar un cambio de sesión durante la descarga");
  }
  const message = "La sesión cambió. Actualiza esta pestaña para continuar.";
  const switchInOtherTab = async ip => {
    const tab = await page.context().newPage();
    try {
      await tab.goto(origin);
      await tab.context().clearCookies();
      const created = await tab.request.post(origin + "/api/v1/demo/start", {
        headers: { "x-inventra-review-ip": ip },
      });
      if (!created.ok()) throw new Error("No se pudo iniciar la segunda demo local");
      await tab.evaluate(() => {
        const channel = new BroadcastChannel("inventra-session-change");
        channel.postMessage(null);
        channel.close();
      });
    } finally {
      await tab.close();
    }
  };

  for (const report of [false, true]) {
    const path = report ? "/dashboard/reportes" : "/dashboard/inventario/productos";
    await page.setViewportSize({ width: report ? 1366 : 390, height: 850 });
    await page.goto(origin + path + (report ? "?report=stock" : ""));
    await page.getByText(/Estás en una demo temporal/).waitFor();
    const matches = url => url.pathname === (report ? path + "/export" : path);
    let release;
    let ready;
    const hold = new Promise(resolve => { release = resolve; });
    const originalResponse = new Promise(resolve => { ready = resolve; });
    const defer = async route => {
      if (!report && !route.request().headers()["next-action"]) return route.continue();
      const response = await route.fetch();
      ready(response.status());
      await hold;
      await route.fulfill({ response });
    };
    let downloads = 0;
    const downloaded = () => { downloads += 1; };
    page.on("download", downloaded);
    await page.route(matches, defer);
    try {
      if (report) {
        await page.getByRole("link", { name: "Exportar CSV", exact: true }).click();
      } else {
        await page.getByRole("button", { name: "Exportar", exact: true }).click();
        await page.getByRole("menuitem", { name: /Todos los resultados/ }).click();
      }
      if (await originalResponse !== 200) throw new Error("La exportación original debía estar autorizada");
      await switchInOtherTab(report ? "198.51.100.185" : "198.51.100.184");
      await page.getByRole("alertdialog", { name: "La sesión cambió", exact: true }).waitFor();
      release();
      await page.getByText(message, { exact: true }).waitFor({ timeout: 5000 });
      if (downloads) throw new Error("Se descargó un archivo de la sesión anterior");
    } finally {
      release();
      await page.unroute(matches, defer);
      page.off("download", downloaded);
    }
  }

  return "Las descargas pendientes de tablas y reportes respetan el cambio de sesión";
}
