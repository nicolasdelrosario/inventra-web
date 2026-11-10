# Proposal

## Why

Las tablas compartidas pueden ocultar el mensaje vacío fuera del ancho visible y mostrar «Página 1 de 0», dificultando interpretar listados sin resultados.

## What Changes

- Hacer visible el estado vacío de tablas anchas sin desplazar horizontalmente y evitar la paginación contradictoria cuando no existen páginas.
- Auditar stock, lotes y kardex poblados en escritorio y móvil, y documentar contraste y límites.
- Aceptación: el mensaje vacío aparece en el área visible inicial; la paginación comunica correctamente la ausencia de resultados; datos, navegación y controles de tablas pobladas permanecen intactos.
- Fuera de alcance: cambios a consultas, datos, permisos o reglas de inventario.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `experiencia-global`: precisar la presentación accesible de tablas vacías.

## Impact

- Componentes de tabla compartidos, sus consumidores y pruebas; sin cambios de API ni migraciones.
