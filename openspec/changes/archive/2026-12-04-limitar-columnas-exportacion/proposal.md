## Why

La exportación de todos los resultados acepta nombres de campos enviados por el navegador y puede devolver atributos que la tabla no presenta. Las etiquetas y opciones también se envían como registros relacionados completos aunque el CSV solo usa su texto.

## What Changes

- Definir en el servidor las columnas exportables de cada listado, con sus valores de presentación.
- Enviar únicamente el texto de las etiquetas y opciones exportadas.
- Verificar la correspondencia entre las columnas del CSV y las tablas para los 15 recursos que usan la exportación compartida.

## Capabilities

### Modified Capabilities

- `filtros-y-exportacion` determina en el servidor qué datos se pueden enviar en la exportación completa de los listados.

## Impact

El cambio afecta la acción de servidor que entrega los CSV de resultados filtrados y su uso desde las tablas compartidas. El endpoint de reportes usa su propio contrato de columnas.
