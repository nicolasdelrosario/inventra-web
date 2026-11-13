## Why
La portada y las páginas legales presentan desbordamiento horizontal en viewports de 320px, dejando enlaces parcialmente fuera de pantalla.

## What Changes
- Corregir el layout responsive mínimo compartido por portada y documentos legales para que todo el contenido y sus enlaces quepan en pantalla.
- Mantener identidad visual, navegación y accesibilidad existentes.

## Alcance
Incluye `/`, `/terminos` y `/privacidad` en tamaños móviles; no incluye cambios de contenido, rutas, datos ni rediseño.

## Criterios de aceptación
- En 320, 390, 768 y desktop, `document.documentElement.scrollWidth` no supera `clientWidth`.
- Los enlaces visibles de esas páginas quedan dentro del viewport y son accesibles.
- No se altera el comportamiento en tamaños grandes.
