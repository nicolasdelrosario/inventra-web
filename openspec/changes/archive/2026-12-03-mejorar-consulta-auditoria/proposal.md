## Why

La bitácora obliga a recorrer páginas sin filtros y presenta los cambios como JSON en una tabla ancha. Esto dificulta localizar un cambio y comprobarlo contra el registro actual.

## What Changes

- Filtrar los eventos por entidad, acción e ID de registro y conservar los filtros al paginar.
- Presentar los eventos y sus valores redactados con etiquetas en español, en un listado que se pueda consultar en móvil.
- Enlazar los productos, movimientos y la configuración de empresa cuando el registro siga disponible dentro de la empresa activa.
- Fuera de alcance quedan cambios de retención, redacción, permisos y escritura de eventos.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `auditoria-cambios` incorpora filtros, una presentación adaptable y enlaces a registros vigentes.

## Impact

- Pantalla de auditoría y consulta paginada de eventos.
- Criterios de aceptación. Los filtros combinados se aplican a toda la bitácora de la empresa. La paginación conserva los filtros. Un evento se puede leer en móvil y el enlace solo aparece para un registro disponible de la misma empresa.
