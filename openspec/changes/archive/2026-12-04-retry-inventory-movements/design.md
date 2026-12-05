## Context

Los movimientos pueden distribuir una partida entre lotes automáticamente. Las partidas persistidas reflejan esa distribución. Para reconocer un reenvío se necesita comparar los datos originales de la solicitud.

## Goals / Non-Goals

- Identificar la misma solicitud al repetirla desde la hoja de Movimientos.
- Mantener los permisos y la atomicidad del registro existente.
- Recuperar la operación incierta en la pestaña que la inició.

## Decisions

- Registrar la clave, la huella del cuerpo validado y el movimiento en una tabla con ámbito de empresa y persona. La relación con el movimiento incluye la empresa.
- Serializar por la clave bajo un bloqueo transaccional. Consultar la tabla antes de validar el inventario actual. Escribir la asociación en la misma transacción que el movimiento, stock, lotes, kardex y auditoría.
- Mantener la forma de la respuesta actual para clientes con y sin clave.
- Conservar el cuerpo pendiente en la sesión de la pestaña. En la hoja, mostrar el estado, el tipo de movimiento, los almacenes y la referencia cuando esté disponible. El reintento envía el mismo cuerpo y la misma clave.

## Risks / Trade-offs

- Es necesario aplicar la migración aditiva antes de habilitar el registro con clave.
- La recuperación tras una recarga depende de que el navegador permita el almacenamiento de sesión.
