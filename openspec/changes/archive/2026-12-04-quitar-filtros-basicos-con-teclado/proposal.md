## Why

Los filtros de selección y de rango ponen el control de limpieza dentro del botón que abre el selector. La X aparece en el recorrido de foco, pero no puede quitar el filtro con Enter o Espacio.

## What Changes

- Dar controles independientes a la apertura y la limpieza de filtros básicos de selección, rango y fecha, con el mismo aspecto compacto de la barra.
- Permitir que Enter o Espacio limpien únicamente el filtro elegido y devuelvan el foco a su botón de apertura.
- Verificar el flujo a 320 px y en escritorio, con otro filtro aplicado en la misma tabla.

## Capabilities

### Modified Capabilities

- `filtros-y-exportacion` especifica la activación por teclado y el destino del foco al limpiar un filtro básico.

## Impact

El alcance cubre los controles básicos compartidos. La lógica de filtrado, la persistencia en URL y los filtros avanzados quedan fuera del cambio.
