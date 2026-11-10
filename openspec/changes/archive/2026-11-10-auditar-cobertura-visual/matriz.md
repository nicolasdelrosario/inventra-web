# Matriz de cobertura visual y permisos

Inventario: 28 archivos `src/app/**/page.tsx`, más el estado global `src/app/not-found.tsx`. El permiso indicado es el requisito de lectura observado en la página o layout; no implica permiso para escribir. Las rutas protegidas requieren sesión y empresa activa. Los estados listados como pendientes no se han demostrado en la evidencia indicada; no significa que no existan.

## Fuentes de evidencia

Las claves apuntan a `tasks.md` bajo `openspec/changes/archive/`, salvo P que está bajo `openspec/changes/`:

- P: `redisenar-portada-ligera` (cambio local aún no archivado); A: `2026-11-09-refinar-experiencia-acceso`; D: `2026-11-09-refinar-dashboard-navegacion`.
- I: `2026-11-09-refinar-listados-inventario`; IP: `2026-11-09-refinar-detalle-producto`; W: `2026-11-09-refinar-vistas-almacenes`.
- O: `2026-11-09-refinar-listados-operaciones`; OD: `2026-11-09-refinar-detalles-operaciones`; PA: `2026-11-09-refinar-proveedores-alertas`.
- RA: `2026-11-09-refinar-reportes-auditoria`; C: `2026-11-09-refinar-vistas-configuracion`; F: `2026-11-10-refinar-demo-y-no-encontrado`.

La evidencia archivada describe navegador emulado, no dispositivos físicos. «Sin evidencia específica» no invalida pruebas más generales del cambio `2026-11-08-mejorar-experiencia-global`.

| # | Ruta | Acceso de lectura | Evidencia registrada | Huecos prioritarios |
|---|---|---|---|---|
| 1 | `/` | Pública | P: portada y controles | Portada local sin commit; no sobrescribir |
| 2 | `/demo` | Pública; demo cerrada | F: tamaños, temas, enlaces | Otros navegadores/dispositivos |
| 3 | `/iniciar-sesion` | Pública | A: foco, error, espera, tamaños/temas | Servicios reales de recuperación |
| 4 | `/olvide-contrasena` | Pública | A: error, espera, respuesta genérica | SMTP real omitido |
| 5 | `/restablecer-contrasena` | Pública; token para operación | A: token y respuesta sintética | SMTP real omitido |
| 6 | `/crear-empresa` | Onboarding; mutación requiere sesión | A: formulario y validación | Guardado y roles adicionales |
| 7 | `/seleccionar-empresa` | Sesión | A: sin/con empresas, error, espera | Casos concurrentes |
| 8 | `/dashboard` | Sesión; métricas según permisos | D: vacío, alertas, admin/visor y empresas | Otros roles y volúmenes |
| 9 | `/dashboard/alertas` | `READ_ALERT` | PA: alerta, lectura y tenant | Tipos y roles restantes |
| 10 | `/dashboard/auditoria` | Sesión; página y consulta restringen a admin/superadmin | RA: vacío; esta auditoría: visor denegado | Eventos poblados, paginación |
| 11 | `/dashboard/reportes` | `VIEW_REPORTS`; exportar requiere `EXPORT_REPORTS` | RA: stock bajo y CSV; esta auditoría: visor sin exportar | Otros reportes y datos poblados |
| 12 | `/dashboard/almacenes/mis-almacenes` | `READ_WAREHOUSE` | W: almacén sintético, diálogo | Más roles y guardado |
| 13 | `/dashboard/almacenes/lotes` | `READ_BATCH` | W: vacío y diálogo | Lotes poblados y estados |
| 14 | `/dashboard/almacenes/stock` | `READ_STOCK` | W: vacío, ajuste y transferencia abiertos | Stock poblado y mutaciones |
| 15 | `/dashboard/proveedores` | `READ_SUPPLIER` | PA: proveedor y menú accesible | Edición/roles restantes |
| 16 | `/dashboard/configuracion/usuarios` | `READ_USER` | C: usuario sintético y diálogo | Guardado y roles restantes |
| 17 | `/dashboard/configuracion/empresa` | `READ_COMPANY_SETTINGS` | C: formulario editable sin guardar | Guardado, imagen y roles restantes |
| 18 | `/dashboard/configuracion/notificaciones` | `READ_NOTIFICATIONS` y `READ_ALERT` | C: vacío; esta auditoría: alerta de visor | Otras alertas y roles |
| 19 | `/dashboard/configuracion/etiquetas` | `READ_TAGS` | C: vacío y diálogo; esta auditoría: visor redirigido | Etiquetas pobladas y guardado |
| 20 | `/dashboard/inventario/unidades` | `READ_UNIT` | I: vacío y diálogo | Datos poblados/roles |
| 21 | `/dashboard/inventario/productos` | `READ_PRODUCT` | I: producto, filtro y diálogo | Volumen, otros roles |
| 22 | `/dashboard/inventario/productos/:id` | `READ_PRODUCT`; controles adicionales por permiso | IP: producto, texto largo, edición y regreso | Variantes y relaciones pobladas |
| 23 | `/dashboard/inventario/categorias` | `READ_CATEGORY` | I: vacío y diálogo | Datos poblados/roles |
| 24 | `/dashboard/operaciones/kardex` | `READ_KARDEX` | O: vacío y filtro | Filas pobladas/roles |
| 25 | `/dashboard/operaciones/movimientos` | `READ_MOVEMENT` | O: vacío y diálogo | Filas pobladas/roles |
| 26 | `/dashboard/operaciones/movimientos/:id` | `READ_MOVEMENT` | OD: movimiento sin partidas | Partidas y roles |
| 27 | `/dashboard/operaciones/ordenes` | `READ_ORDER` | O: vacío, notas sin guardar | Órdenes pobladas/roles |
| 28 | `/dashboard/operaciones/ordenes/:id` | `READ_ORDER`; acciones según estado y permiso | OD: borrador sin partidas; esta auditoría: borrador y enviado con una partida | Recepciones, estados y roles restantes |
| — | 404 global | Según ruta y sesión | F: público autenticado y producto inexistente | Respuesta inicial 200 observada en producto inexistente; investigar aparte |

## Hallazgos conocidos y prioridad

- Tablas vacías compartidas muestran «Página 1 de 0» y el mensaje vacío puede quedar fuera del área inicial en móvil (I/W/O). Requiere alcance propio por afectar componentes compartidos.
- Productos hace una consulta duplicada con registro en servidor (I); requiere revisión separada de privacidad y rendimiento.
- Auditoría poblada, kardex/lotes/stock con filas y movimientos con partidas necesitan QA aislado; no se deduce seguridad o accesibilidad completa del estado vacío.
- `loading.tsx` y `error.tsx` no aparecen en el inventario; algunos estados se implementan dentro de las páginas o componentes, por lo que no se afirma que falten.
