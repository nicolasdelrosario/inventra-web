## Why

Cuando falla la carga de una página, el estado predeterminado puede mostrar un mensaje técnico en inglés y retirar la navegación. La persona necesita saber que hubo un fallo y poder reintentar la misma consulta.

## What Changes

- Mostrar un estado de error en español con una acción para reintentar la página actual.
- Conservar la cabecera y la navegación del espacio de trabajo cuando el fallo se limita a su contenido.
- Verificar el fallo y la recuperación con una consulta real en PostgreSQL aislado, tanto en móvil como en escritorio.

## Capabilities

### Modified Capabilities

- `experiencia-global`: recuperación de fallos inesperados al cargar páginas.

## Impact

La interfaz cubrirá fallos inesperados de página. Las respuestas de API, las validaciones de formularios, los permisos y el esquema de datos conservan sus contratos. Se acepta el cambio cuando un fallo se anuncia sin detalles internos y la pantalla recupera sus datos conservando la dirección y sus filtros.
