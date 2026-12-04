## Context

La API agrupa las cantidades por partida para comprobar el saldo y registra cada lote por separado en el movimiento. El formulario actual conserva una sola cantidad y un lote por partida.

## Goals / Non-Goals

Registrar toda la entrega en un envío y recuperar el reparto si hace falta reintentar. La creación de lotes sigue disponible en la gestión de lotes.

## Decisions

- Mantener una fila inicial y ofrecer filas adicionales cuando haya varios lotes elegibles. Todas las filas comparten el saldo de la partida y los selectores ofrecen lotes distintos del mismo producto, variante y almacén.
- Reutilizar los campos y botones del dashboard, apilar los controles cuando hay poco ancho y enfocar una fila al añadirla o quitar otra con el teclado.
- Guardar solo las cantidades positivas con sus lotes en la solicitud pendiente, usando la clave de idempotencia existente. Restaurar todas esas filas si un conflicto definitivo permite corregir la recepción.
- Mantener en la misma pestaña los números de lote elegidos para mostrarlos si la orden ya se completó al recargar. Estos datos de presentación se almacenan junto a la solicitud y quedan fuera del cuerpo enviado a la API.

## Risks / Trade-offs

El saldo puede cambiar después de cargar el formulario. El servidor comprueba la suma dentro de la transacción y el flujo de conflicto actualiza el saldo antes de volver a enviar.
