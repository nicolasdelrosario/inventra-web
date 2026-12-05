## Why

La interfaz puede anunciar una lectura con una respuesta que no confirma la acción. Si falla el contador de la campana, el último dato puede seguir mostrándose como vigente.

## What Changes

- Exigir la confirmación HTTP prevista para anunciar una lectura individual o colectiva.
- Comunicar el error junto al control enfocado y permitir reintentar.
- Distinguir en la campana un contador no disponible de un conteo válido.

## Capabilities

### New Capabilities

### Modified Capabilities

- `alertas-inventario` amplía las verificaciones de lectura y conteo.

## Impact

Controles de lectura y campana del panel. Los permisos y el registro de lecturas pertenecen a los requisitos existentes.
