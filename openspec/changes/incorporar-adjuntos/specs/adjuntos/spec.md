## Purpose

Permite asociar archivos a registros de inventario y operar sobre ellos de forma autorizada, aislada por empresa y sin exposición pública permanente.

## ADDED Requirements

### Requirement: Adjuntos asociados a entidades
El sistema SHALL permitir asociar adjuntos a productos, proveedores, movimientos y órdenes de compra existentes, verificando que la entidad destino pertenece a la misma empresa que el adjunto.

#### Scenario: Adjuntar archivo a entidad de la empresa
- **WHEN** un usuario autorizado adjunta un archivo a una entidad propia compatible
- **THEN** el sistema SHALL conservar la asociación y metadatos dentro de esa empresa

#### Scenario: Entidad destino de otra empresa
- **WHEN** el usuario intenta adjuntar un archivo a una entidad de otro tenant
- **THEN** el servidor SHALL denegar la operación sin crear la asociación

### Requirement: Acceso privado con autorización
El sistema SHALL aplicar autorización de servidor y aislamiento por tenant en carga, listado, descarga y eliminación. La lectura SHALL requerir permiso de lectura sobre la entidad asociada y la carga y eliminación SHALL requerir permiso de escritura sobre ella. Los archivos SHALL permanecer privados y las descargas SHALL requerir autorización vigente; el sistema SHALL NOT publicar una URL permanente sin protección.

#### Scenario: Descarga no autorizada
- **WHEN** un usuario de otra empresa o sin permiso solicita descargar un adjunto
- **THEN** el servidor SHALL denegar el acceso y no SHALL revelar su contenido ni ubicación interna

#### Scenario: Usuario autorizado descarga
- **WHEN** un usuario autorizado solicita un adjunto de una entidad de su empresa
- **THEN** el sistema SHALL validar acceso y entregar el archivo por un mecanismo privado

#### Scenario: Operación sin permiso de entidad
- **WHEN** un usuario carece del permiso de lectura o escritura requerido para la operación sobre la entidad
- **THEN** el servidor SHALL denegarla sin revelar el contenido ni modificar el adjunto

### Requirement: Validación y ciclo de vida seguro
El sistema SHALL almacenar archivos en almacenamiento privado compatible con S3. En el límite de confianza, SHALL aceptar únicamente PDF, PNG y JPEG de hasta 10 MB y SHALL inspeccionar la firma del contenido, sin confiar solo en el MIME declarado. Los fallos de almacenamiento SHALL limpiar el objeto parcial y evitar metadatos huérfanos.

#### Scenario: Archivo no permitido o firma no coincidente
- **WHEN** el archivo no es PDF, PNG o JPEG, excede 10 MB o su firma no coincide con el tipo esperado
- **THEN** el sistema SHALL rechazar la carga sin conservar contenido accesible ni metadatos

#### Scenario: Fallo durante la carga
- **WHEN** falla la persistencia durante la carga de un archivo
- **THEN** el sistema SHALL eliminar el objeto parcial y no SHALL dejar una asociación descargable
