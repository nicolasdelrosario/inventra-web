## Why

El listado de productos consulta valores personalizados aunque el usuario no pueda editar desde la tabla. La exportación CSV también los carga aunque sus columnas solo usen datos del catálogo y etiquetas.

## What Changes

- Consultar los valores personalizados en el listado cuando se necesitan para editar.
- Agrupar cada valor una vez por producto para preparar las filas editables.
- Verificar que los resultados filtrados y sus conteos, etiquetas y valores editables se conservan según el uso del listado.

## Capabilities

### Modified Capabilities

- `campos-personalizados` especifica cuándo el listado necesita cargar estos valores y conserva su lectura en la ficha.

## Impact

El cambio afecta el servicio de listado de productos, su uso en la página del catálogo y su consulta para el CSV completo.
