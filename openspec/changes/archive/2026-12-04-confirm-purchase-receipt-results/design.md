## Context

La API verifica la clave de idempotencia antes de comprobar las cantidades y el estado de la orden. El control de sesión puede devolver `409` antes de llegar a esa lógica.

## Goals / Non-Goals

- Conservar las partidas y la clave hasta conocer el resultado del envío.
- Mostrar un acceso directo al movimiento confirmado a quienes tienen permiso de lectura.
- Reutilizar las tablas, el historial y las reglas de autorización de recepciones.

## Decisions

- Reconocer el conflicto de sesión por su código y encabezado. Una respuesta de éxito debe identificar la orden, la clave y el mismo movimiento en los dos campos del cuerpo de la API.
- Devolver un conflicto de dominio cuando una clave ya registrada corresponde a otra orden o a partidas distintas. La transacción conserva las cantidades y el inventario.
- Mantener el aviso de éxito junto a la sección de recepción y darle foco al terminar. La navegación al detalle respeta `READ_MOVEMENT`.

## Risks / Trade-offs

- La recuperación tras recargar exige acceso al almacenamiento de sesión del navegador, como en el flujo actual.
