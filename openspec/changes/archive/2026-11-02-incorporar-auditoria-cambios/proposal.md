## Why

README requiere trazabilidad de productos, movimientos, usuarios y empresas con usuario, acción, entidad, datos y fecha, pero no se observa un módulo ni tabla de auditoría en el esquema actual. Hace falta un registro consultable y protegido que no se confunda con el kardex.

## What Changes

- Registrar actor, acción, entidad, valores anterior y posterior y fecha para mutaciones de productos, empresas, membresías y movimientos.
- Restringir la consulta a administradores autorizados en el servidor y al tenant correspondiente; excluir o redactar estrictamente cualquier secreto de los datos capturados.
- Presentar el historial de cambios como auditoría, sin duplicar movimientos ni registros de kardex.
- No fijar política de retención o purga; queda fuera hasta definición explícita.

## Acceptance Criteria

- Las mutaciones cubiertas registran siempre actor, acción, entidad, valores anterior/posterior y fecha: el usuario autenticado para operaciones autenticadas y un actor de sistema explícito para operaciones automáticas aplicables; nunca se omite silenciosamente el actor.
- Solo administradores autorizados pueden consultar auditoría y las consultas respetan el aislamiento por empresa.
- Ningún secreto se persiste ni expone en la auditoría; esta no duplica movimientos ni filas de kardex.
- No se aplica purga automática hasta que se apruebe una política de retención.

## Capabilities

### New Capabilities
- `auditoria-cambios`: Registro y consulta protegida de cambios de negocio.

### Modified Capabilities
- Ninguna.

## Impact

Se prevé una capacidad transversal en persistencia/API y superficies de consulta. Debe coordinarse con `asegurar-acceso-y-membresias`, `validar-aislamiento-multiempresa` y `asegurar-kardex-e-historial`. El esquema actual contiene responsables de movimientos pero no entidades de auditoría; esto no afirma que exista auditoría.
