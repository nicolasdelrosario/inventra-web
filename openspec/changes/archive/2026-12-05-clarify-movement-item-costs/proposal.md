## Why

El detalle de una transferencia puede mostrar cero como costo unitario aunque el Kardex haya registrado un importe positivo. El cero de la partida y el costo aplicado al movimiento representan datos distintos.

## What Changes

- Conservar la ausencia de costo unitario al registrar partidas nuevas y mostrar el costo guardado de la partida con una etiqueta específica.
- Mostrar el costo unitario y el importe total aplicados que constan en Kardex a quien tenga acceso a esa lectura. La tabla y el CSV usarán los mismos valores.
- Distinguir los importes en cero de los ausentes y mantener la precisión en céntimos.

## Capabilities

### New Capabilities

### Modified Capabilities

- `operaciones-inventario` distingue costo de partida e importes aplicados en el detalle y sus exportaciones.

## Impact

Afecta el registro del campo de costo de la partida y la consulta y exportación de partidas. La valoración, los saldos, las referencias históricas y los permisos vigentes se mantienen.
