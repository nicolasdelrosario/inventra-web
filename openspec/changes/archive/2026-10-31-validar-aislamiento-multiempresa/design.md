## Context

Los controladores suelen pasar `ctx.session.companyId` a servicios de productos, variantes/opciones, categorías, unidades, proveedores, product-suppliers, etiquetas, almacenes, lotes, stock, movimientos y kardex. `src/server/db/schema.ts` contiene companyId y claves/FKs, que no necesariamente garantizan que dos referencias relacionadas pertenezcan al mismo tenant. Completar inventario para pedidos/ítems. La vigencia de sesión se define en `acceso-y-membresias`; ver `proposal.md` y spec para alcance y contrato.

## Goals / Non-Goals

**Goals:** Aplicar el tenant confiable a lecturas y escrituras y validar las relaciones antes de producir efectos.

**Non-Goals:** Cambiar algoritmos de stock/lotes/kardex, rediseñar autorización por rol o añadir restricciones de esquema preventivas sin evidencia.

## Decisions

- Derivar tenant de sesión autenticada y pasar `companyId` desde el controlador al servicio; no usar el campo de empresa del body/query como autoridad. Incluir consultas por ID, listados, conteos y exportaciones para evitar canales laterales de lectura.
- Para cada mutación, consultar cada referencia con `id + companyId` y verificar compatibilidad de relaciones (por ejemplo, variante del producto indicado y lote/almacén asociados a esa empresa). No confiar solo en FKs simples: una FK puede comprobar existencia sin comprobar tenant común.
- Mantener validación y escrituras dentro de la misma transacción cuando haya cambios compuestos. Validar las referencias antes del primer cambio y abortar si alguna falla; conservar dentro de la transacción los efectos existentes en stock, lotes, movimientos y kardex para asegurar rollback conjunto.
- Responder igual para recurso de otro tenant e inexistente, sin detalles identificables. Preferir la respuesta de no encontrado ya compatible con la API antes que introducir un nuevo formato.
- Cubrir callers reales por servicio y pruebas con dos tenants; no introducir una abstracción transversal hasta confirmar duplicación concreta.

## Risks / Trade-offs

- Consultas scoped extra cuestan lecturas → mantener selects mínimos y medir antes de optimizar; no eliminar validaciones por rendimiento especulativo.
- FKs actuales podrían no codificar tenant común → probar relaciones; proponer cambio de esquema solo si la validación transaccional no basta y auditar datos antes de migrar.
- Inventario incompleto de JSON/exportaciones/pedidos puede dejar brechas → enumerar esos callers explícitamente antes de cerrar.
- Transacciones amplias aumentan contención → limitar alcance a validaciones y mutaciones dependientes, conservando atomicidad.

## Migration Plan

Sin migración inicialmente. Añadir filtros y validaciones en servicios existentes y pruebas negativas. Si resulta indispensable una restricción compuesta, preparar migración no destructiva tras revisar filas existentes; no borrar ni corregir datos automáticamente.

## Open Questions

- No hay controlador, servicio, esquema de request ni caller de pedidos/ítems implementado en `src`; solo hay tipos de esquema de DB y una ruta de navegación. No existe operación que aislar hasta implementar ese módulo.
- ¿Qué código uniforme de no encontrado corresponde a los contratos actuales para registros ajenos e inexistentes?
