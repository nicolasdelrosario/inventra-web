## Why

Una entrada o recepción que requiere un lote nuevo remite al listado general. La persona tiene que volver a elegir la posición y puede perder el borrador al cambiar de página.

## What Changes

- Ofrecer la creación de lotes en la entrada y en cada partida de recepción gestionada por lotes.
- Mostrar como referencia el producto, la variante y el almacén de destino y conservar esos identificadores durante el alta.
- Actualizar las opciones al guardar el lote y conservar los datos de la operación en curso.

## Capabilities

### Modified Capabilities

- `ciclo-lotes` incorpora el alta en la posición de la entrada.
- `ordenes-compra` incorpora el alta en la posición de la partida pendiente.

## Impact

Se reutilizan la hoja de creación y la autorización de lotes existentes. Quedan fuera las salidas, transferencias, migraciones y cambios de saldo durante el alta.
