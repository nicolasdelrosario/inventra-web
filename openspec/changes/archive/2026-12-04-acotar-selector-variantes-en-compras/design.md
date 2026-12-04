# Design

## Context

Las páginas de alta y de edición obtienen el mismo conjunto completo de variantes. El detalle ya consulta las partidas guardadas y puede aportar los datos necesarios para etiquetarlas en el formulario.

## Decisions

- La consulta de opciones se ejecuta al abrir el selector y espera una pausa breve al escribir. Busca en el texto compuesto por producto, variante y SKU, trata los comodines como literales y devuelve hasta 20 opciones de la empresa activa. Usa los permisos de creación o edición de órdenes.
- La primera carga obtiene solo los proveedores y almacenes del formulario. El detalle incluye el SKU de la variante guardada con el mismo alcance que su nombre. La partida conserva su propia etiqueta y su costo editable al buscar.
- El selector reutiliza los controles de búsqueda del proyecto. Distingue catálogo vacío, búsqueda sin resultados y error recuperable.

## Risks / Trade-offs

- Una búsqueda amplia puede dejar coincidencias fuera del primer grupo. La persona puede especificar el nombre o el SKU y la consulta prioriza el SKU exacto.

## Migration Plan

Desplegar el formulario y la consulta de opciones juntos. Ambos usan las tablas existentes.
