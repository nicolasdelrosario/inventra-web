## Why

Inventra deja de admitir nuevas subidas de archivos. Hay que retirar los controles y rutas que las permiten sin perder los adjuntos que ya existan ni sus metadatos.

## What Changes

- Retirar la carga y eliminación de adjuntos de la interfaz, API, almacenamiento y roles.
- Retirar el selector de archivo de logo; conservar la visualización del logo configurado por URL.
- Conservar el listado y la descarga privada autorizada de adjuntos históricos.
- Detener el worker y toda limpieza automática para que no se eliminen objetos existentes.
- Conservar tablas, columnas, migraciones, metadatos y configuración requerida para leer objetos históricos.

## Acceptance Criteria

- No existe control de selección ni endpoint o método de almacenamiento de aplicación para subir archivos.
- No existe acción de eliminación ni proceso automático capaz de borrar objetos históricos.
- Los adjuntos existentes continúan listándose y descargándose con autorización y aislamiento por empresa.
- Los intentos de usar rutas de escritura no modifican metadatos ni objetos.
- No se eliminan objetos, metadatos, tablas, columnas ni migraciones.
- Se conserva el campo de logo basado en URL y se muestra el logo existente sin ofrecer subida.

## Capabilities

### Modified Capabilities
- `adjuntos`: solo lectura de adjuntos históricos; sin carga, eliminación ni limpieza automática.

## Impact

Cambios en UI, endpoints de adjuntos, adaptador S3, roles y documentación. Se conservan el esquema y las migraciones históricas; no se requiere migración de datos ni operación de borrado.
