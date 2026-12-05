## Why

La hoja vuelve a enviar el número y ambas fechas del lote aunque la persona haya editado un solo campo. Eso puede revertir el vencimiento o la fabricación que se actualizaron mientras la hoja estaba abierta.

## What Changes

- Enviar solo los metadatos editados y validar las fechas con el registro vigente.
- Mostrar el motivo y la fecha registrada cuando una edición parcial sea incompatible.
- Conservar los permisos, las cantidades, el historial y las reglas de calendario existentes.

## Capabilities

### Modified Capabilities

- `ciclo-lotes` incorpora la edición parcial de metadatos y su validación concurrente.

## Impact

Cambian la hoja de edición, el contrato de actualización y la persistencia de metadatos. El alta de lotes conserva su contrato.
