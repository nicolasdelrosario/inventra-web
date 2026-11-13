# Propuesta: animar submenús del sidebar

## Why

El sidebar necesitaba comunicar mejor la apertura y cierre de grupos sin distraer durante el trabajo operativo.

## What Changes

Añadir una transición breve y cuidada al desplegar/plegar submenús del sidebar, sincronizar la flecha indicadora y respetar `prefers-reduced-motion`. Mantener el comportamiento actual de exclusividad (un solo grupo abierto), navegación y accesibilidad.

## Fuera de alcance

Cambios de estructura, navegación, estilos generales, nuevas dependencias o animaciones en otras superficies.

## Criterios de aceptación

- Al abrir o cerrar un grupo, el submenú se revela/oculta suavemente y la flecha rota en sincronía.
- Los estados se interrumpen correctamente al alternar grupos; solo uno queda abierto.
- Con movimiento reducido, se omite el desplazamiento/animación espacial.
- El control permanece usable con teclado y conserva su semántica expandida.
