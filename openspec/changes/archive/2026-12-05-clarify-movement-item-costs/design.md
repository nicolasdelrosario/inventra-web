## Context

Los movimientos guardan el costo indicado en cada partida. El Kardex registra el costo aplicado y su importe exacto. En una transferencia aparecen dos asientos para la misma partida.

## Goals / Non-Goals

- Mostrar qué costo tiene cada partida y cuánto se registró al ejecutarla.
- Conservar ceros históricos, distinguir ausencias nuevas y mantener el acceso al Kardex sujeto a su permiso.

## Decisions

- Persistir el costo de una partida como nulo cuando se omite y seguir usando el valor de cálculo vigente para registrar el Kardex.
- Leer únicamente un asiento compatible con la empresa, movimiento, partida, posición, lote y cantidad. Usar el destino de una entrada y el origen de una salida o transferencia.
- Mantener el costo de partida en una columna independiente. Consultar y exportar importes aplicados solo si el servidor autoriza la lectura de Kardex. Tomar el valor total del asiento exacto, en céntimos.

## Risks / Trade-offs

- Un cero histórico sigue mostrándose como el valor que se guardó. Una partida con asientos ausentes o ambiguos conserva sus datos y muestra la valoración aplicada como ausente.
