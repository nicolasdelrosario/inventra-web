# Tasks

## 1. Dirección y línea base

- [x] 1.1 Documentar el contrato visual específico de portada y registrar capturas y mediciones comparables del estado actual en móvil y escritorio.
- [x] 1.2 Revisar el contenido y las acciones existentes, incluidos `#features`, inicio de sesión y WhatsApp; registrar en el contrato qué comportamientos se conservan.

## 2. Rediseño y ligereza

- [x] 2.1 Implementar cabecera visible y accesible en ambos tamaños; comprobar teclado, menú móvil, foco y destinos.
- [x] 2.2 Sustituir el hero animado por una composición editorial morada y una representación fiel identificada como ejemplo; comprobar que no existe canvas continuo y que el contenido está visible sin animación.
- [x] 2.3 Reorganizar funcionalidades, CTA, FAQ y footer para explicar el producto sin claims inventados ni enlace de demo deshabilitada; comprobar todos los enlaces y las interacciones. Los enlaces legales se retiraron de la portada porque sus rutas redirigían al login; no se crearon páginas legales.
- [x] 2.4 Crear `DESIGN.md` y documentar los tokens, componentes y decisiones de diseño realmente implementados; comprobar que representa el resultado y no altera otras superficies.
- [x] 2.5 Hacer que el header se oculte al bajar y reaparezca al subir, manteniendo el header al inicio y protegiendo menú móvil/foco de teclado.
- [x] 2.6 Añadir botón sol/luna a portada y dashboard junto a notificaciones; usar `next-themes` y verificar persistencia entre vistas.

## 3. Verificación integrada

- [x] 3.1 Revisar visualmente `/` y dashboard a 390 y 1440 píxeles, modos claro/oscuro y movimiento reducido; comprobar overflow, scroll del header, cambio/persistencia de tema, navegación por teclado y contenido. Chromium: ambas vistas sin overflow horizontal (scrollWidth=clientWidth); header oculto al bajar y visible al subir; menú móvil y foco de teclado lo mantienen visible. Tema alternó y persistió tras recarga y navegación; en dashboard el botón aparece junto a notificaciones. Con `prefers-reduced-motion: reduce`, transición computada `none`. Consola sin errores de hidratación en una sesión limpia con tema oscuro; se observaron únicamente 401 esperados de `/api/v1/auth/me` antes de autenticar.
- [x] 3.2 Comparar métricas de carga/ejecución en el mismo contexto y documentar cifras y limitaciones; ejecutar detector Impeccable. Los únicos avisos corresponden a tamaños de `not-found.tsx`, fuera de los archivos modificados y del alcance de portada.
- [x] 3.3 Ejecutar `pnpm lint`, `pnpm typecheck`, `pnpm build`, pruebas aplicables y `openspec validate redisenar-portada-ligera --strict`; revisar el diff. Verificación final: lint, typecheck, build, OpenSpec strict y `git diff --check` pasan; suite `pnpm test`: 85 aprobadas, 19 omitidas por requerir servicios locales; prueba focalizada de portada aprobada.
- [x] 3.4 Actualizar y ejecutar pruebas focalizadas del header y toggle (`node --import tsx --test tests/homepage-content.test.ts`: 1 aprobada); validar OpenSpec antes de archivar.

## Workflow follow-up

- Sincronizar especificaciones y archivar tras verificar el cambio; preparar commits limitados a este alcance y no hacer push sin solicitud.
