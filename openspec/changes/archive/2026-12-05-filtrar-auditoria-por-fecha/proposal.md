## Why

Para investigar un cambio ocurrido en un día conocido, los administradores recorren páginas de otros días aunque ya sepan qué entidad o registro buscar.

## What Changes

- Añadir fechas de inicio y fin opcionales, inclusive, con el calendario de Lima que usa la bitácora.
- Conservar los filtros al paginar, permitir corregir fechas inválidas y mantener accesible el historial completo de cada registro.
- El alcance se limita a consultar los eventos ya registrados por la empresa activa.

## Capabilities

### Modified Capabilities

- `auditoria-cambios` admite intervalos de fechas combinados con sus filtros existentes.

## Impact

El formulario, la validación de parámetros y la consulta de auditoría incorporan el intervalo. Se verificará el cambio con pruebas de límites de día, paginación y una sesión administrativa local.
