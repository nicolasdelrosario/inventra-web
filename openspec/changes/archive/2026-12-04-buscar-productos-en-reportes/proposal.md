# Proposal

## Why

El filtro de reportes carga el catálogo completo en cada visita y obliga a buscar dentro de un desplegable nativo. El costo inicial crece con el catálogo aunque la persona solo quiera revisar sus resultados.

## What Changes

- Buscar productos por nombre o SKU cuando se abre el selector. Mostrar hasta 20 coincidencias por consulta e incluir productos inactivos identificados como tales.
- Obtener inicialmente solo el producto aplicado en la URL. Conservarlo al corregir otros filtros, cambiar de reporte o navegar entre páginas.
- Permitir quitar el filtro de producto sin cambiar las demás selecciones.

## Capabilities

### Modified Capabilities

- `dashboard-y-reportes`: filtro de producto con búsqueda acotada.

## Impact

Filtro de reportes y selector compartido de catálogo. Se reutiliza la búsqueda de producto autorizada de la empresa activa.
