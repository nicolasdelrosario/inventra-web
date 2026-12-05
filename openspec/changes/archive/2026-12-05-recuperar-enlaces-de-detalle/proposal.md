# Proposal

## Why

Los enlaces mal copiados a órdenes y movimientos pueden activar el aviso de fallo inesperado. Los detalles inexistentes pueden mostrar el aviso público y devolver un estado de éxito cuando la respuesta ya empezó a enviarse.

## What Changes

- Validar el identificador de cada detalle operativo antes de consultar el registro y comprobar su disponibilidad en la empresa activa antes de mostrar las secciones del detalle.
- Responder con HTTP 404 en la carga directa de un producto, proveedor, movimiento u orden con identificador inválido, inexistente o de otra empresa. Conservar la navegación del dashboard y ofrecer el regreso al listado que corresponde al enlace.
- Mantener los flujos de autenticación, permisos y página pública mediante pruebas de regresión. El alcance comprende las cuatro fichas del dashboard.

## Capabilities

### Modified Capabilities

- `experiencia-global` incorpora la recuperación de enlaces a registros no disponibles dentro del dashboard.

## Impact

Rutas de detalle de productos, proveedores, movimientos y órdenes de compra, estados de página no encontrada y pruebas de navegador.
