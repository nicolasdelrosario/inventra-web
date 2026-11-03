## Why

El README contempla archivos para productos, órdenes de compra, movimientos y proveedores, pero no existe un módulo o flujo de adjuntos en la API. La capacidad permitirá asociar documentos a registros sin exponer archivos de una empresa a otra.

## What Changes

- Vincular adjuntos a productos, proveedores, movimientos y órdenes existentes.
- Aplicar permisos de lectura y escritura de la entidad en el servidor y aislamiento por empresa.
- Usar almacenamiento privado compatible con S3; aceptar PDF, PNG y JPEG de hasta 10 MB e inspeccionar la firma del contenido.
- Validar tipo y tamaño en el límite de confianza, limpiar ante fallos y evitar URL pública permanente.
- Fuera de alcance: procesamiento/edición de documentos y enlaces públicos permanentes.

## Acceptance Criteria

- Se pueden asociar archivos a productos, proveedores, movimientos y órdenes, validando que cada entidad destino pertenece a la empresa del usuario.
- Carga, consulta, descarga y eliminación verifican autorización en servidor; los archivos permanecen privados y no se exponen mediante URL pública permanente.
- MIME, tamaño y firma se validan en backend: PDF, PNG y JPEG hasta 10 MB; los fallos no dejan contenido parcial ni metadatos huérfanos.
- El almacenamiento es privado y compatible con S3; el acceso depende de los permisos de lectura/escritura de la entidad.

## Capabilities

### New Capabilities
- `adjuntos`: Asociación y acceso seguro a archivos de entidades del inventario.

### Modified Capabilities
- Ninguna.

## Impact

Se prevé una capacidad transversal de metadatos, API y almacenamiento privado que alcance productos, proveedores, movimientos y órdenes. Depende de `asegurar-acceso-y-membresias` y `validar-aislamiento-multiempresa`. No se identifica almacenamiento de adjuntos existente.
