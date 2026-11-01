## Why

El esquema y la navegación ya reservan órdenes de compra, pero sus módulos de dominio están vacíos y no existe el flujo conectado para crear, enviar y recibirlas. Completarlo permite gestionar compras sin perder coherencia entre órdenes, existencias, lotes y kardex.

## What Changes

- Añadir alta y edición de órdenes y partidas, con proveedor, almacén, producto y una variante existente, cantidades y costos en céntimos.
- Permitir enviar la orden al proveedor como transición de estado; no se presupone envío de correo ni integración externa.
- Registrar recepciones parciales o completas, con cantidades acumuladas que no excedan lo ordenado, de forma transaccional e idempotente frente a reintentos.
- Integrar cada recepción con `unificar-operaciones-inventario` para reflejar una sola vez stock, lotes y kardex.
- Permitir edición y cancelación únicamente en borrador; una orden enviada podrá recibirse, pero no editarse ni cancelarse. Las órdenes parciales no podrán cancelarse y las recibidas/canceladas serán terminales.
- Rechazar sobre-recepción, y hacer idempotente cada recepción con una clave estable persistida y el registro de sus partidas; reutilizar una clave con contenido distinto se rechazará.
- Reutilizar permisos existentes `READ_ORDER`, `CREATE_ORDER`, `UPDATE_ORDER`, `APPROVE_ORDER`, `RECEIVE_ORDER` y `DELETE_ORDER` para las acciones correspondientes.
- Requerir una variante existente por partida, porque el inventario actual no admite stock, movimientos ni kardex sin variante; no crear variantes predeterminadas ni ampliar ese modelo en este cambio.
- Fuera de alcance: compras, pagos, facturación, CRM, automatizaciones y comunicaciones externas.

## Acceptance Criteria

- Un usuario autorizado puede crear una orden borrador con referencias de su empresa y consultar/modificarla sin acceso cruzado entre empresas.
- Enviar la orden registra el estado `sent` sin disparar comunicaciones externas.
- Recepciones parciales o completas no superan las cantidades ordenadas y actualizan stock, lotes y kardex una sola vez, incluso ante reintentos concurrentes.
- Solo borradores se editan o cancelan; las órdenes `sent` y `partial` no se cancelan ni editan, las recibidas/canceladas son terminales y se rechaza el exceso recibido.
- La misma clave y contenido de recepción devuelve el resultado previo sin repetir efectos de inventario; reutilizar la clave con otro contenido se rechaza.

## Capabilities

### New Capabilities
- `ordenes-compra`: Gestión y recepción segura de órdenes de compra.

### Modified Capabilities
- Ninguna.

## Impact

Se prevé conectar `src/models/purchase-orders/`, `src/models/purchase-order-items/`, la ruta Elysia, navegación y las tablas existentes `purchase_orders`/`purchase_order_items` de `src/server/db/schema.ts`. La idempotencia persistente requiere una tabla aditiva de recepciones y su migración, que no se aplicará durante desarrollo. Depende de `asegurar-acceso-y-membresias`, `validar-aislamiento-multiempresa`, `unificar-operaciones-inventario`, `asegurar-ciclo-lotes` y `asegurar-kardex-e-historial`. No se afirma que el flujo esté implementado.
