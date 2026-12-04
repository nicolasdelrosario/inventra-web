# Proposal

## Why

Los reportes renderizan hasta 1 000 filas de una vez y la pantalla corta la consulta en el mismo límite que la descarga. Esto encarece la primera lectura y deja sin navegación los resultados posteriores.

## What Changes

- Cargar hasta 25 filas por página, consultar una adicional para detectar la siguiente y permitir revisar resultados más allá del límite de exportación.
- Conservar los filtros en la navegación y volver al inicio al aplicarlos o limpiarlos.
- Compartir el orden y los filtros entre la consulta paginada y la descarga. Mostrar el límite de filas del CSV junto a la acción.
- Hacer visible el desplazamiento de columnas en móvil y permitirlo con teclado.

## Capabilities

### Modified Capabilities

- `dashboard-y-reportes`: navegación de resultados y alcance explícito del CSV.

## Impact

Consulta de reportes, vista y pruebas de integración. La descarga conserva sus columnas, permisos y límite de 1 000 filas.
