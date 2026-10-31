## Why

Las rutas y servicios de dominio reciben IDs de recursos relacionados y consultan datos por empresa, pero el límite de confianza debe garantizar que cada referencia y resultado pertenece a la empresa de la sesión. Sin esa garantía, una referencia ajena podría producir acceso cruzado o efectos parciales.

## What Changes

- Validar en servidor que empresa, producto, variante, almacén, lote, categoría, proveedor y etiqueta relacionados pertenecen a la empresa activa antes de leer o mutar.
- Derivar siempre la empresa de la sesión vigente, nunca de un `companyId` suministrado por el cliente.
- Evitar revelar existencia de recursos ajenos y garantizar que una referencia inválida no deja efectos parciales.
- Añadir pruebas negativas multiempresa y transaccionales para los callers identificados.

**Criterios de aceptación:** las referencias propias funcionan; referencias de otra empresa o inexistentes se rechazan sin distinguir existencia ajena; listados y detalles no filtran registros ajenos; una solicitud con cualquier referencia inválida no deja escrituras, existencias, lotes ni kardex parciales.

**Fuera de alcance:** cambios en reglas de cantidades, existencias, lotes o kardex distintas a impedir efectos parciales ante referencias inválidas; autorización por rol (cambio separado), diseño visual y migraciones destructivas.

## Capabilities

### New Capabilities
- `aislamiento-multiempresa`: aislamiento por empresa de consultas, referencias relacionadas y transacciones de dominio.

### Modified Capabilities

Ninguna.

## Impact

Servicios/controladores de productos, variantes/opciones, categorías, proveedores, etiquetas, almacenes, lotes, stock, movimientos, kardex y pedidos/ítems; `src/server/db/schema.ts`; pruebas de servicios/API. La mayoría de controladores observados pasan `ctx.session.companyId` a servicios, pero la validación de coherencia de referencias relacionadas debe cubrirse en cada ruta de escritura. El cambio de acceso y membresías aporta la vigencia de la sesión; este cambio no reimplementa autenticación ni lógica de autorización por rol.
