# adjuntos Specification

## Purpose
Conservar el acceso privado a adjuntos históricos sin permitir nuevas cargas ni eliminar datos existentes.

## Requirements

### Requirement: Acceso de solo lectura a adjuntos históricos
El sistema SHALL permitir listar y descargar adjuntos históricos únicamente con autorización vigente sobre la entidad asociada y aislamiento por empresa. El sistema SHALL NOT permitir nuevas cargas, eliminación de adjuntos ni publicación de URLs permanentes.

#### Scenario: Usuario autorizado consulta adjuntos históricos
- **WHEN** un usuario con permiso de lectura consulta adjuntos de una entidad de su empresa
- **THEN** el sistema SHALL listar metadatos no sensibles y permitir descargar el contenido mediante el servidor

#### Scenario: Usuario sin autorización solicita acceso
- **WHEN** un usuario de otra empresa o sin permiso de lectura solicita listar o descargar un adjunto
- **THEN** el servidor SHALL denegar el acceso sin revelar el contenido ni la ubicación interna

#### Scenario: Cliente intenta cargar o eliminar un adjunto
- **WHEN** un cliente envía una petición de escritura de adjuntos
- **THEN** el sistema SHALL rechazarla sin modificar objetos ni metadatos

### Requirement: Preservación de datos y almacenamiento históricos
El sistema SHALL conservar objetos existentes, filas de adjuntos, cola histórica, esquema y migraciones. No SHALL ejecutar procesos automáticos que borren objetos o metadatos. La configuración de almacenamiento necesaria para leer buckets históricos SHALL mantenerse.

#### Scenario: Despliegue de la modalidad de solo lectura
- **WHEN** se despliega la retirada de cargas y borrados
- **THEN** los datos y objetos históricos SHALL permanecer intactos y consultables con autorización

#### Scenario: Logo de empresa configurado por URL
- **WHEN** se edita la información de empresa
- **THEN** el sistema SHALL mostrar el logo existente por URL sin ofrecer un selector de archivo
