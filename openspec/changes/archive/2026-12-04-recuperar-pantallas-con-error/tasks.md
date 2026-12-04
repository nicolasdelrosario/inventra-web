## 1. Recuperación de páginas

- [x] 1.1 Agregar los límites de error y reutilizar la acción de reintento.
- [x] 1.2 Documentar el estado en el sistema de diseño.

## 2. Verificación

- [x] 2.1 Comprobar en Playwright que una falla transitoria presenta el aviso y se recupera en la misma URL en móvil y escritorio.
- [x] 2.2 Ejecutar lint, typecheck, pruebas, build y validación estricta de OpenSpec.

`tests/browser/page-retry.js` parte del listado filtrado de Productos con el aviso visible y la consulta nuevamente disponible. La verificación usó un rol dedicado de PostgreSQL en una base desechable para interrumpir y restaurar la lectura del listado y de las membresías.
