# Proposal

## Why

Las actualizaciones muestran dos instantáneas completas, lo que dificulta encontrar las diferencias. Para consultar otros eventos del mismo registro hay que copiar su identificador al filtro. Una entrada de filtro inválida también borra selecciones válidas del formulario.

## What Changes

- Mostrar los valores auditados que cambiaron, con el antes y el después juntos. Mantener la consulta de instantáneas completas y los avisos de campos textuales.
- Enlazar directamente al historial filtrado del registro, incluidos los eventos de registros eliminados.
- Conservar los filtros editables al rechazar una combinación inválida e identificar el campo que requiere corrección.

## Capabilities

### Modified Capabilities

- `auditoria-cambios`: comparación y navegación por registro.

## Impact

Consulta y presentación de la bitácora. Los cambios operan sobre las instantáneas redactadas y mantienen las autorizaciones de auditoría y de los registros de origen.
