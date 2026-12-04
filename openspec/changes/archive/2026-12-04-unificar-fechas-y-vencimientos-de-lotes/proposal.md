# Proposal

## Why

El formulario compara las fechas de lote con hora cero y rechaza una fabricación y un vencimiento en el mismo día. La API acepta algunos pares del mismo día según la hora. Además, al recibir una compra se puede elegir un lote vencido sin ver su estado.

## What Changes

- Validar fabricación y vencimiento por el día UTC registrado. Admitir que ambas fechas correspondan al mismo día, porque el lote permanece vigente hasta el final de ese día en Lima.
- Mostrar la fecha y el estado del vencimiento al seleccionar un lote en movimientos o recepciones. Mantener visibles esos datos después de elegirlo.
- Aplicar el cambio a la validación y presentación de fechas de lotes. Las reglas de asignación, recepción y saldo conservan su alcance actual.

## Capabilities

### Modified Capabilities

- `ciclo-lotes` unifica las reglas de captura y muestra el vencimiento en los selectores operativos.

## Impact

Esquemas y servicio de lotes, consultas de opciones en movimientos y compras y sus formularios.
