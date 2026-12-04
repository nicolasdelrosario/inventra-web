## Context

La página y el CSV usan la misma validación de filtros. La página puede mostrar los valores editables enviados sin usarlos para consultar el reporte hasta que sean válidos y estén dentro de la empresa activa.

## Goals / Non-Goals

- Permitir que el usuario corrija un filtro, vuelva a aplicar el reporte o limpie los filtros desde la misma página.
- Mantener los controles nativos de fecha y selección, usando la jerarquía y los componentes existentes.
- Conservar los nombres de campos, el orden y las unidades del CSV para sus consumidores.

## Decisions

- Leer los primeros valores de la URL en un solo lugar. Mostrar las fechas editables y las selecciones que coincidan con opciones de la empresa activa.
- Consultar y ofrecer la descarga solo cuando los filtros sean válidos. Mostrar los errores y el estado sin filas dentro de la página de reportes.
- Compartir una definición ordenada de columnas por reporte entre la tabla y el CSV. La tabla usa etiquetas en español y deja el identificador interno del producto en el CSV.

## Risks / Trade-offs

- Un elemento fuera de alcance o eliminado se reemplaza por la opción general del selector, con un error visible hasta que se vuelva a aplicar el filtro.
