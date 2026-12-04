## Why

Una transferencia reutiliza el lote de destino si coincide su número, incluso cuando sus fechas de fabricación o vencimiento son distintas. Esto puede asignar a las unidades transferidas una fecha que no corresponde y cambiar qué saldo se ofrece para otras operaciones.

## What Changes

- Comprobar las fechas registradas del lote antes de acumular su saldo en un destino con el mismo número.
- Rechazar la transferencia completa si alguna fecha difiere y mostrar el número de lote en la hoja de movimiento.
- Identificar con el campo correspondiente los conflictos por número de referencia duplicado.

## Capabilities

### Modified Capabilities

- `ciclo-lotes` preserva los días de fabricación y vencimiento al reutilizar un lote de destino.
- `operaciones-inventario` distingue el conflicto de referencia de otros conflictos de un movimiento.

## Impact

Se aplica a las transferencias explícitas y automáticas. Las fechas de lotes históricos se conservan para que el operador pueda contrastarlas con el lote físico.
