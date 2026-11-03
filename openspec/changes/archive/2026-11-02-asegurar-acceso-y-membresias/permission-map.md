# Mapa de permisos del servidor

| Operación | Permiso |
|---|---|
| Productos GET/POST/PATCH/DELETE | READ/CREATE/UPDATE/DELETE_PRODUCT |
| Categorías GET/POST/PATCH/DELETE | READ/CREATE/UPDATE/DELETE_CATEGORY |
| Unidades GET/POST/PATCH/DELETE | READ/CREATE/UPDATE/DELETE_UNIT |
| Proveedores GET/POST/PATCH/DELETE | READ/CREATE/UPDATE/DELETE_SUPPLIER |
| Variantes y opciones GET/POST/PATCH/DELETE (generación bulk incluida) | READ/CREATE/UPDATE/DELETE_VARIANT |
| Almacenes GET/POST/PATCH/DELETE | READ/CREATE/UPDATE/DELETE_WAREHOUSE |
| Lotes GET/POST/PATCH/DELETE | READ/CREATE/UPDATE/DELETE_BATCH |
| Stock GET/ajustar/transferir | READ_STOCK / ADJUST_STOCK / TRANSFER_STOCK |
| Movimientos GET/lista+detalle/POST | READ_MOVEMENT / READ_MOVEMENT / CREATE_MOVEMENT |
| Etiquetas GET y mutaciones | READ_TAGS / MANAGE_TAGS |
| Relación producto-proveedor (mutaciones) | UPDATE_PRODUCT |
| Empresas GET /my-company y PATCH /my-company | READ_COMPANY_SETTINGS / MANAGE_COMPANY_SETTINGS |
| Empresas POST (onboarding) | Sesión autenticada; no requiere membresía ni permiso de workspace |
| Kardex (controlador no montado) | READ_KARDEX en todas las lecturas |
| Páginas SSR | Permiso READ de la entidad correspondiente (productos, categorías, unidades, proveedores, almacenes, lotes, stock, movimientos, kardex, usuarios, ajustes de empresa, etiquetas); catálogos auxiliares se consultan solo si existe su permiso (si no, lista vacía) |

La autorización HTTP usa `requirePermission` en opciones de ruta; la autorización SSR se ejecuta mediante `verifySession(Permission)` antes de la carga principal.
