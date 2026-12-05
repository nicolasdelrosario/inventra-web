## Why

La interfaz envía una baja por miembro. Una selección que incluye al último administrador puede quitar a otras personas aunque el diálogo informe un rechazo.

## What Changes

- Validar la selección y registrar las bajas y su auditoría en una transacción.
- Aplicar a todo el lote la regla de conservar un administrador activo.
- Nombrar la acción «Quitar de la empresa», explicar el efecto y permitir revisar una selección desactualizada.

## Capabilities

### Modified Capabilities

- `acceso-y-membresias` define la baja atómica de membresías y su confirmación.

## Impact

Se añade una operación en lote con los permisos existentes. La baja individual conserva su contrato. Cambia el diálogo de membresías y la visibilidad de sus acciones según el rol.
