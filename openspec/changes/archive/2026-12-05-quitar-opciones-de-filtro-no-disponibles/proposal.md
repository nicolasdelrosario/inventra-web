## Why

Un filtro guardado puede mezclar referencias disponibles con otras que ya no ofrece el selector. El aviso actual permite reconocer el problema, pero recuperar el filtro exige reconstruir la selección.

## What Changes

- Añadir una acción para quitar las opciones no disponibles desde el selector.
- Conservar los valores disponibles, los demás criterios y el operador lógico.

## Capabilities

### Modified Capabilities

- `filtros-y-exportacion` permite recuperar parcialmente un filtro guardado.

## Impact

Selectores facetados del filtro básico y de los dos modos avanzados.
