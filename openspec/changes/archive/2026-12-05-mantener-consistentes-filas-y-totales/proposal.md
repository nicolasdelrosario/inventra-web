## Why

Algunos listados consultan las filas de una página, el total y los datos asociados en sentencias separadas. Una escritura concurrente entre ellas puede dejar la página y su pie con resultados incompatibles.

## What Changes

- Obtener filas, datos asociados y total desde una sola vista consistente de PostgreSQL por consulta del listado.
- Aplicar la misma lectura a los CSV que usan esos listados y conservar los filtros, el orden y la separación por empresa.

## Capabilities

### Modified Capabilities

- `filtros-y-exportacion` establece la consistencia de filas y totales dentro de cada respuesta.

## Impact

Afecta los listados con total de páginas que combinan varias lecturas. Las consultas que ya resuelven todo en una sentencia conservan su implementación. El alcance de la consistencia es una respuesta, y cada navegación posterior consulta el estado vigente.
