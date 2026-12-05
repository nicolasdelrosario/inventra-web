/* eslint-disable @typescript-eslint/no-unused-expressions -- Playwright CLI evalúa el archivo como una función. */
// prettier-ignore
async (page) => {
  const origin = new URL(page.url()).origin;
  if (!["127.0.0.1", "localhost"].includes(new URL(origin).hostname)) throw new Error("Usa una demo local de Inventra.");
  const endpoint = `${origin}/api/v1/products`;
  const session = await page.request.get(`${origin}/api/v1/auth/me`);
  if (!session.ok() || !(await session.json()).isDemo) throw new Error("La prueba requiere una sesión de demo.");
  await page.setViewportSize({ width: 320, height: 800 });

  for (const entry of ["detalle", "listado"]) {
    const values = {
      name: `Producto en revisión desde ${entry}`, sku: `REV-${crypto.randomUUID()}`,
      hasLots: false, hasVariants: false, minStock: 5, maxStock: 100,
      costPriceCents: 100, salePriceCents: 200, isActive: true,
    };
    const created = await page.request.post(endpoint, { data: values });
    if (!created.ok()) throw new Error("No se pudo crear el producto de demo.");
    const product = await created.json();
    const detailPath = `${origin}/dashboard/inventario/productos/${product.id}`;
    const productEndpoint = `${endpoint}/${product.id}`;
    if (entry === "detalle") {
      await page.goto(detailPath);
      await page.getByRole("button", { name: "Editar", exact: true }).press("Enter");
    } else {
      await page.goto(`${origin}/dashboard/inventario/productos?sku=${values.sku}`);
      await page.getByRole("button", { name: `Acciones para ${values.name}, ${values.sku}`, exact: true }).press("Enter");
      await page.getByRole("menuitem", { name: "Editar", exact: true }).press("Enter");
    }

    const editor = page.getByRole("dialog", { name: "Editar producto", exact: true });
    const description = editor.getByPlaceholder("Descripción", { exact: true });
    const submit = editor.getByRole("button", { name: "Guardar", exact: true });
    const draft = `Descripción local de ${entry}`;
    await description.fill(draft);
    const saved = { ...values, name: `Versión guardada desde ${entry}`, minStock: 11, costPriceCents: 450 };
    const remote = await page.request.patch(productEndpoint, { data: saved });
    if (!remote.ok()) throw new Error("No se pudo guardar una versión desde la otra sesión.");
    const savedRevision = (await remote.json()).updatedAt;

    const saving = page.waitForResponse(response => response.url() === productEndpoint && response.request().method() === "PATCH");
    await submit.press("Enter");
    const conflict = await saving;
    if (conflict.status() !== 409) throw new Error(`El borrador abierto desde ${entry} recibió HTTP ${conflict.status()} en vez de 409.`);
    if (conflict.request().postDataJSON().expectedUpdatedAt !== product.updatedAt ||
        (await conflict.json()).code !== "PRODUCT_REVISION_CONFLICT") {
      throw new Error("El guardado no identificó la revisión que se mostró al abrir el formulario.");
    }

    await editor.getByRole("alert").filter({ hasText: "Tus cambios siguen en el formulario." }).waitFor();
    if (await description.inputValue() !== draft || await submit.getAttribute("aria-disabled") !== "true") {
      throw new Error("El conflicto descartó el borrador o permitió volver a enviarlo.");
    }
    const viewSaved = editor.getByRole("link", { name: "Abrir versión guardada en otra pestaña", exact: true });
    const focused = await viewSaved.evaluate(node => node === document.activeElement);
    if (!focused) throw new Error("La recuperación perdió el foco del teclado.");
    const newPage = page.context().waitForEvent("page");
    await viewSaved.press("Enter");
    const current = await newPage;
    try {
      await current.getByRole("heading", { name: saved.name, exact: true }).waitFor();
      const result = await page.request.get(endpoint);
      const stored = result.ok() && (await result.json()).find(candidate => candidate.id === product.id);
      if (!stored || stored.minStock !== saved.minStock || stored.costPriceCents !== saved.costPriceCents || stored.description === draft) {
        throw new Error("Un borrador anterior cambió el producto guardado.");
      }
      if (entry === "detalle") {
        const malformed = await page.request.patch(productEndpoint, { data: { ...saved, expectedUpdatedAt: "revisión inválida" } });
        if (malformed.status() !== 422) throw new Error("La API aceptó una revisión con formato inválido.");
        await current.getByRole("button", { name: "Editar", exact: true }).press("Enter");
        const currentEditor = current.getByRole("dialog", { name: "Editar producto", exact: true });
        await currentEditor.getByPlaceholder("Descripción", { exact: true }).fill(draft);
        const applying = current.waitForResponse(response => response.url() === productEndpoint && response.request().method() === "PATCH");
        await currentEditor.getByRole("button", { name: "Guardar", exact: true }).press("Enter");
        const accepted = await applying;
        if (!accepted.ok() || accepted.request().postDataJSON().expectedUpdatedAt !== savedRevision || (await accepted.json()).description !== draft) {
          throw new Error("No se pudo aplicar la edición desde la versión guardada.");
        }
      }
      if (await description.inputValue() !== draft) throw new Error("Se perdió el borrador al revisar la versión guardada.");
    } finally {
      await current.close();
    }
  }

  return "La ficha y el listado conservan el borrador y protegen la versión guardada a 320 px.";
}
