# Proposal

## Why

Una exportación que todavía se prepara puede finalizar después de aplicar otros filtros. El aviso desaparece con los resultados anteriores, pero la descarga tardía puede confundirse con el reporte visible.

## What Changes

- Cancelar la preparación cuando se sustituye la consulta aplicada o se abandona el reporte.
- Mantener la descarga en curso durante la paginación de esa misma consulta.

## Capabilities

### Modified Capabilities

- `dashboard-y-reportes` define cuándo sigue vigente la preparación del CSV.

## Impact

Enlace de exportación de Reportes, comprobación de sesión durante la descarga y verificación en navegador. Se conservan la consulta, las columnas y el límite de exportación.
