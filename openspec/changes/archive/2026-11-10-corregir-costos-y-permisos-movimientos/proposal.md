# Proposal

## Why

La entrada de inventario acepta el costo unitario en la interfaz, pero guarda cero porque el campo del formulario no coincide con el esquema. Además, los roles de solo lectura ven una acción para crear movimientos aunque no tengan `CREATE_MOVEMENT`.

## What Changes

- Vincular el control de costo unitario y los valores iniciales/agregados al campo que consume el esquema; conservar la entrada en soles y el cálculo actual a céntimos en servidor.
- Mostrar «Nuevo movimiento» solo cuando la sesión tenga `CREATE_MOVEMENT`; mantener la autorización del servidor como límite de seguridad.

### Criterios de aceptación

- Una entrada con costo unitario positivo conserva el importe esperado en partida, Kardex y valorización de saldo.
- Un usuario con `CREATE_MOVEMENT` ve y usa el control; un usuario sin ese permiso no lo ve. La API continúa rechazando solicitudes no autorizadas.
- La creación, salida/transferencia, cantidades, filtros, exportación y permisos de lectura no cambian.

### Fuera de alcance

- Cambiar el modelo de moneda, las reglas de valorización, las autorizaciones de servidor, o la experiencia de otros movimientos y formularios.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `operaciones-inventario`: conservar los costos de entrada y ocultar la acción de creación a roles sin permiso.

## Impact

- `src/models/movements/components/movement-form.tsx`, `src/models/movements/forms.ts`, `src/models/movements/components/movements-table-toolbar-actions.tsx` y sus callers.
- Pruebas focalizadas del formulario y visibilidad según permiso; sin cambios de esquema, API ni dependencias.
