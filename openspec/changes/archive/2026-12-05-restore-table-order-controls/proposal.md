## Why

Un enlace puede conservar el orden de una tabla mientras su cabecera lo muestra inactivo al recargar. Además, marcar una casilla cambia el contador de selección sin aplicar el resaltado de fila previsto por el diseño.

## What Changes

- Resolver los identificadores de columnas de la misma manera en la tabla y al cargar el estado inicial de orden y filtros.
- Mostrar la fila seleccionada con el estilo del componente compartido.
- Comprobar que el orden restaurado coincide con la paginación, la selección visible y el CSV.

## Capabilities

### New Capabilities

### Modified Capabilities

- `filtros-y-exportacion` conserva la indicación del orden guardado y el resaltado de selección visible en tablas operativas.

## Impact

Afecta la resolución de columnas y el estado visual de las filas en la tabla compartida. El alcance conserva las reglas de los servicios, los permisos y el formato CSV.
