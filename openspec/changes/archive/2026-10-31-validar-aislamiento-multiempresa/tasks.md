## 1. Inventario de callers y consultas

- [x] 1.1 Trazar controladores y servicios de productos, variantes/opciones, categorías, unidades, proveedores, product-suppliers, etiquetas, almacenes, lotes, stock, movimientos, kardex y pedidos/ítems; registrar consultas, escrituras, exportaciones y referencias recibidas.
- [x] 1.2 Inspeccionar `src/server/db/schema.ts` y definir pruebas con dos empresas para cada relación identificada.

## 2. Validar el límite multiempresa

- [x] 2.1 Asegurar filtros de tenant derivados de sesión en consultas por ID, listados, conteos y exportaciones de los callers enumerados.
- [x] 2.2 Validar pertenencia y compatibilidad de referencias de producto/variante/almacén/lote/categoría/proveedor/etiqueta dentro de operaciones transaccionales.
- [x] 2.3 Confirmar rollback completo ante referencias inválidas, incluidos stock, lotes, movimientos y kardex, sin cambiar sus reglas de negocio.
- [x] 2.4 Uniformar la respuesta para registros ajenos e inexistentes sin filtrar datos ni existencia.

## 3. Pruebas y verificación

- [x] 3.1 Añadir pruebas negativas de lectura y mutación cruzada para cada familia de endpoints y de ausencia de efectos parciales.
- [x] 3.2 Ejecutar pruebas focalizadas existentes, `pnpm lint` y `pnpm typecheck`.
