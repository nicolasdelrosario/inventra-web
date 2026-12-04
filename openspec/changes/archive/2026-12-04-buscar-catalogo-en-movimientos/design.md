# Design

## Context

Cada partida necesita el indicador de lotes de su producto y las opciones activas de variante. Los cambios de configuración deben reflejarse al recuperar un movimiento rechazado.

## Decisions

- Añadir una consulta acotada con el permiso de lectura de productos. La consulta por texto prioriza SKU exactos y ordena los demás resultados por nombre e identificador. La consulta por identificador conserva los datos de la selección aunque cambie el texto de búsqueda. Ambas participan en la invalidación existente de productos.
- Reutilizar los componentes de búsqueda del proyecto. El selector de productos consulta al abrirse y espera una pausa breve al escribir. El selector de variantes filtra las opciones activas que ya obtiene para la partida. El selector abierto conserva su propio desplazamiento dentro de la hoja modal.
- Limpiar la variante, el lote y el costo al cambiar de producto y conservar la cantidad. La selección de una variante sigue siendo explícita.

## Risks / Trade-offs

- Una búsqueda amplia puede tener más de 20 coincidencias. El campo de búsqueda queda disponible y los SKU exactos tienen prioridad.

## Migration Plan

Desplegar la API y la hoja juntas. El cambio utiliza las tablas y los permisos existentes.
