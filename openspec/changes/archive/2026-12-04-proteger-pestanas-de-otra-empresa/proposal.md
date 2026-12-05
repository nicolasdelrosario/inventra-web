# Proposal

## Why

Al cambiar de empresa, la cookie compartida se actualiza en todas las pestañas. Una pestaña anterior puede seguir mostrando datos y formularios de otra empresa cuando las solicitudes ya apuntan a la empresa nueva.

## What Changes

- Avisar cuando la sesión compartida cambia y pedir confirmación antes de abandonar la vista y sus ediciones pendientes.
- Comprobar en el servidor que las operaciones del espacio abierto y sus exportaciones coinciden con la sesión actual antes de procesarlas.
- Verificar la recuperación al regresar a una pestaña cuando esta no recibió el aviso inicial.

## Capabilities

### Modified Capabilities

- `experiencia-acceso` incorpora la recuperación de pestañas con una sesión anterior.
- `aislamiento-multiempresa` incorpora la comprobación del contexto de la vista en solicitudes operativas.

## Impact

Layout protegido, cliente HTTP, sesión y exportaciones. El alcance excluye persistir borradores, sincronizar dispositivos y cambiar el contrato de clientes externos que no envían contexto de una vista.
