## 1. Preparación y cobertura

- [x] 1.1 Inventariar las 30 rutas (`src/app/**/page.tsx`) y layouts/componentes reutilizados; iniciar recorrido de navegador en móvil y escritorio.
- [x] 1.2 Crear cuenta de revisión sin empresa solo en `localhost:5432/inventra_db`, con credencial efímera no guardada; verificar login y cero memberships antes del onboarding.
- [x] 1.3 Crear datos mínimos de QA desde la app y confirmar tenant y rol Admin; cuenta sintética con empresa, almacén y producto para revisar pantallas protegidas.

## 2. Páginas públicas y acceso

- [x] 2.1 Retirar métricas, testimonios y claims no aprobados; los CTA de contacto nombran WhatsApp.
- [x] 2.2 Corregir foco del header oculto y menú móvil colapsado, estados del FAQ y enlace anidado; el hero se detiene con `prefers-reduced-motion`.
- [x] 2.3 Revisar `/`, `/demo`, login, recuperación, restablecimiento, crear empresa y seleccionar empresa en móvil y escritorio; conservar sus controles de seguridad.

## 3. Rutas operativas

- [x] 3.1 Revisar dashboard, inventario, categorías/unidades, lotes/stock/almacenes y proveedores; corregir desbordamientos, jerarquía y estados vacíos/errores observados.
- [x] 3.2 Revisar movimientos, kardex, órdenes de compra y reportes; corregir problemas reproducibles sin cambiar reglas de inventario.
- [x] 3.3 Revisar alertas, auditoría y pantallas de configuración; corregir consistencia, accesibilidad y adaptación responsiva.
- [x] 3.4 Revisar rutas de detalle y flujos CRUD con teclado, carga, errores y datos largos; verificar tenant y permisos.

## 4. Verificación y cierre

- [x] 4.1 Recorrer las 28 rutas inventariadas en escritorio y móvil con cuentas locales sintéticas; probar onboarding sin empresa, selección de tenant, detalle ajeno (404 sin filtrar datos), formularios y detalles operativos. Sin rutas omitidas en el inventario revisado.
- [x] 4.2 Ejecutar suite focalizada y completa (80 pasaron; 19 pruebas de integración omitidas por requerir servicios/base desechable), `tsc --noEmit`, ESLint y build de producción. Los comandos `pnpm lint` y `pnpm typecheck` no alcanzan el script: pnpm detiene la instalación previa por scripts de dependencias ignorados (`ERR_PNPM_IGNORED_BUILDS`); se verificaron los binarios locales directamente.
- [x] 4.3 Ejecutar detector Impeccable (sin hallazgos), sincronizar la especificación principal, validar este cambio en estricto y revisar `git diff --check`; archivar el cambio y preparar un commit limitado a sus archivos de implementación, prueba y especificación. `openspec validate --all --strict` también se ejecutó y falla por requisitos largos preexistentes en nueve especificaciones/cambios ajenos; `openspec validate --specs` y la validación estricta de este cambio pasan.

### Limitación de dominio observada

El esquema exige `variantId` para los ítems de movimientos. Los productos simples sin variantes no pueden recibir movimientos; el formulario ahora explica el requisito y valida la selección, pero no se alteró el modelo de inventario ni el esquema. Habilitar movimientos sin variantes requiere una decisión de dominio separada.
