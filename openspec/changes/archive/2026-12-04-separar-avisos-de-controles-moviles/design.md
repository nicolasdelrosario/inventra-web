# Design

## Context

El componente compartido de Sonner coloca los avisos en el extremo inferior de forma predeterminada. Las hojas de confirmación usan ese mismo borde en pantallas estrechas.

## Decisions

- Usar el mismo umbral de 640 px que el diálogo de selección para ubicar los avisos en la parte alta de pantallas estrechas, con espacio para la cabecera y el área segura.
- Conservar un solo anunciador, con rótulo «Avisos». La ubicación predeterminada de escritorio sigue siendo inferior derecha.
