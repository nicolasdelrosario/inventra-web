# Proposal

## Why

Las fichas muestran un error de adjuntos en la demo porque consultan un recurso que allí no está disponible. En un espacio real, un fallo de listado o descarga interrumpe la consulta del archivo y obliga a volver a la ficha.

## What Changes

- Omitir la sección de adjuntos en la demo.
- Permitir reintentar un listado fallido desde la ficha y mantener visible la lista cuando falle una descarga.
- Identificar el archivo en el control de descarga y mostrar su estado mientras se recupera el contenido.

## Capabilities

### Modified Capabilities

- `adjuntos` incorpora estados de carga y recuperación en la consulta de archivos históricos.

## Impact

El cambio afecta la sección compartida de adjuntos de productos, proveedores, movimientos y órdenes. La verificación cubre fallos temporales, reintentos y la descarga del contenido autorizado.
