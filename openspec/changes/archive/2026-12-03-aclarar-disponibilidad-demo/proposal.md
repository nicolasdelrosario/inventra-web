# Proposal

## Why

La portada ofrece probar una demo incluso si el despliegue no puede crear espacios. La página permite empezar el formulario y solo comunica el problema después del clic. `DESIGN.md` aún describe la etapa anterior a la demo pública.

## What Changes

- Mostrar el enlace de prueba en portada cuando el despliegue tenga configurada una cabecera de IP confiable. En la página de demo, verificar la disponibilidad antes de ofrecer la acción.
- Mantener visibles inicio de sesión y contacto si la demo no está disponible. Mostrar el tiempo de espera indicado por el servidor cuando se alcance la cuota.
- Alinear la documentación de diseño con el recorrido público vigente y mantener su composición y tema.

## Capabilities

### Modified Capabilities

- `demostracion-temporal`: disponibilidad del recorrido público y respuesta visible de cuota.

## Impact

Portada, página de demo y directrices de diseño. La creación, caducidad y autorización se conservan en el servidor.
