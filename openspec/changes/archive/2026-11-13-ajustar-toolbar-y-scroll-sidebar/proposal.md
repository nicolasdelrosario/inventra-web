# Proposal

## Why

En contenedores intermedios, «Opciones de vista» conserva un margen automático que la separa indebidamente del resto de acciones. Además, el dashboard fuerza una altura mínima de viewport dentro de un `SidebarInset` con margen, creando scroll vertical artificial.

## What Changes

- Alinear Opciones de vista a la izquierda en toolbar apilada/estrecha y mantenerla a la derecha en toolbar amplia, sin alterar tamaños.
- Evitar que el contenido protegido fuerce una altura viewport más márgenes que produzca scroll vacío; conservar el scroll del contenido y el sidebar.

Fuera de alcance: cambios de tamaño de controles, navegación/sidebar y comportamiento de scroll propio de contenido largo.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `experiencia-global`: comportamiento adaptable de toolbar y altura/scroll de la superficie operativa.

## Impact

Toolbars compartidas de tablas, layout protegido y especificación `experiencia-global`. Sin cambios de API, datos o dependencias.
