## Why

El producto puede dejar de gestionarse por lotes aunque tenga stock asignado a ellos, porque el guardado solo compara si ambos saldos coinciden. Una entrada preparada antes del cambio también puede dejar saldo en un lote de un producto que ya se gestiona sin lotes.

## What Changes

- Rechazar la desactivación si queda saldo positivo en algún lote, aunque coincida con el stock de la posición.
- Validar la configuración vigente antes de escribir una entrada. Si cambió mientras se preparaba, conservar el borrador y permitir corregir el lote o continuar sin lote, según corresponda.
- Explicar la condición junto al interruptor del producto y verificar que los saldos y el Kardex permanecen intactos ante el rechazo.

## Capabilities

### Modified Capabilities

- `ciclo-lotes` precisa la transición con saldos conciliados, la serialización y el comportamiento de entradas preparadas con otra configuración.
- `ordenes-compra` incorpora el conflicto recuperable por cambio de configuración de lotes antes de una recepción.

## Impact

Se ajustan la edición de productos, el registro de entradas y los reintentos de recepción. Quedan fuera las migraciones y la reparación de saldos históricos.
