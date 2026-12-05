## Why

Una descarga CSV iniciada en una sesión anterior puede entregarse después de que la pestaña detecta un cambio de sesión. En las tablas operativas, el control también parece disponible mientras se prepara un archivo de todos los resultados.

## What Changes

- Confirmar la sesión y la empresa activa al recibir los datos de una exportación interactiva de todos los resultados o de un reporte.
- Detener la entrega de archivos de una sesión anterior y mostrar el aviso de cambio de sesión.
- Mostrar el estado de preparación en el botón compartido de exportación y evitar repetir la misma solicitud pendiente.

## Capabilities

### New Capabilities

### Modified Capabilities

- `filtros-y-exportacion` protege las descargas pendientes y muestra el estado de preparación en las tablas.
- `dashboard-y-reportes` confirma la sesión al descargar un reporte desde el enlace interactivo.

## Impact

Afecta la exportación completa de tablas y la descarga interactiva de reportes. El cambio usa la comprobación de sesión existente y conserva los permisos, filtros, alcances de exportación y formato CSV.
