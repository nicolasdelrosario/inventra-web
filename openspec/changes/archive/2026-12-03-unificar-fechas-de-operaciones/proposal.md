## Why

Las tablas convierten las marcas de tiempo con la zona del proceso que las renderiza. Un mismo registro puede cambiar de día entre el servidor y el navegador. Los filtros de fecha también usan límites distintos según la tabla.

## What Changes

- Mostrar las marcas de tiempo de operaciones en la zona de Lima y localizar los calendarios en español.
- Usar el día elegido y límites de día completos en los filtros de las tablas y sus CSV.
- Mostrar y guardar la fecha prevista de una orden como fecha de calendario.

## Capabilities

### Modified Capabilities

- `experiencia-global` especifica fechas estables entre servidor y navegador.
- `filtros-y-exportacion` especifica límites de fechas para tablas operativas.
- `ordenes-compra` especifica la fecha prevista de calendario.

## Impact

El cambio afecta al formato de fechas, los filtros compartidos y las tablas que los usan. Los reportes que especifican UTC, los timestamps persistidos y las columnas del CSV conservan sus contratos.
