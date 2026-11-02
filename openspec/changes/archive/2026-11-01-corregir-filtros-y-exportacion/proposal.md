## Why

Hay discrepancias entre `tagIds` y `tagsIds`, el filtrado avanzado resuelve únicamente columnas directas y ciertos rangos numéricos pueden degradarse a igualdad. La exportación CSV utiliza el modelo de filas visible, que con paginación manual cubre solo la página cargada y no neutraliza fórmulas de hoja de cálculo.

## What Changes

- Corregir y especificar consistencia de filtros básicos/avanzados, incluidos campos relacionales, etiquetas y rangos numéricos.
- Distinguir exportar página actual, todos los resultados filtrados y selección; preservar filtros, orden/scope de tenant y permisos en cada modalidad.
- Neutralizar contenido CSV que pueda ejecutarse como fórmula y comunicar límites/truncamiento de exportaciones grandes.
- Fuera de alcance: exportaciones ilimitadas, formatos distintos de CSV y acceso a datos no autorizados.

## Acceptance Criteria

- Filtros de etiquetas, campos relacionales permitidos y rangos completos o parciales producen resultados consistentes; los no admitidos se rechazan explícitamente. (Ver [Filtros coherentes y verificables](specs/filtros-y-exportacion/spec.md#requirement-filtros-coherentes-y-verificables).)
- La exportación de página y selección contiene solo el alcance indicado; exportar resultados incluye las coincidencias filtradas autorizadas hasta el límite declarado, no solo la página cargada. (Ver [Exportaciones CSV con alcance explícito](specs/filtros-y-exportacion/spec.md#requirement-exportaciones-csv-con-alcance-explícito).)
- Filtros y exportaciones respetan tenant y permisos del servidor, incluso ante identificadores de otra empresa. (Ver [Privacidad de filtros y exportaciones](specs/filtros-y-exportacion/spec.md#requirement-privacidad-de-filtros-y-exportaciones).)
- El CSV escapa contenido y neutraliza fórmulas; si se alcanza el límite, informa que el resultado puede estar truncado. (Ver [CSV seguro y límites comunicados](specs/filtros-y-exportacion/spec.md#requirement-csv-seguro-y-límites-comunicados).)

## Capabilities

### New Capabilities
- `filtros-y-exportacion`: comportamiento coherente de filtros y exportación CSV segura y explícita.

### Modified Capabilities

## Impact

`src/lib/filter-columns.ts`, `src/lib/export.ts`, `src/hooks/use-data-table.ts`, esquemas y consultas/listados de modelos, incluidos productos y etiquetas. No se añade dependencia; se requieren pruebas focalizadas para parser/filtros/CSV. Aislamiento y autorización se rigen por `validar-aislamiento-multiempresa` y `asegurar-acceso-y-membresias`.
