## Context

Ver `proposal.md` y `specs/filtros-y-exportacion/spec.md`. Los listados combinan parser de query string con `filterColumns` que resuelve directamente la columna de tabla; algunos listados implementan joins manualmente. `useDataTable` usa paginación manual y `exportTableToCSV` serializa filas de la tabla, seleccionadas o de la página/modelo local.

## Goals / Non-Goals

**Goals:** Unificar nombres/semántica de filtro, permitir resolución controlada de relaciones y definir exportación page/selected/all con protección CSV y límite explícito.

**Non-Goals:** Exportación sin límite, nueva dependencia de CSV, formatos alternativos o ampliar permisos.

## Decisions

- Mantener un identificador canónico por filtro de punta a punta y normalizar compatibilidad del nombre `tagIds`/`tagsIds` en un solo límite, en vez de preservar dos variantes divergentes.
- La selección de varias etiquetas coincide si la entidad tiene al menos una de ellas; los operadores avanzados de exclusión comprueban que no tenga ninguna seleccionada.
- Resolver filtros relacionados mediante mapeo explícito del listado a join/condición autorizados; rechazar identificadores desconocidos. No aceptar directamente nombres arbitrarios de columnas enviados por cliente.
- Definir export-all como consulta del servidor que reutiliza los mismos filtros, contexto de empresa y política de autorización del listado; export-page y selección visible se mantienen como modos distintos. La consulta recupera como máximo 1.001 filas, entrega 1.000 y advierte si se trunca.
- Tratar CSV como contenido no confiable: comillas y separadores se escapan según CSV y prefijos que disparan fórmulas se neutralizan en celdas de texto. Validar casos de tab, CR/LF y whitespace antes de signo de fórmula.
- Para números, parsear decimales válidos y convertir campos monetarios mediante la utilidad monetaria existente; un rango con extremo único aplica comparación, no igualdad.

## Risks / Trade-offs

- [Exportar todas las coincidencias puede consumir recursos] → Límite explícito, manejo de truncamiento y pruebas en el umbral; evitar cargar conjuntos ilimitados en memoria.
- [Cambiar semántica de selección entre páginas] → Exportar solo la selección visible conocida por la página cargada y explicitarlo en la interfaz.
- [Neutralizar CSV puede cambiar visualmente valores que parecen fórmulas] → Mantener contenido como texto, aplicar protección de manera consistente y probar prefijos de riesgo.
- [Filtros relacionales varían por módulo] → Implementar solo mapeos declarados; fallar claro cuando el módulo no soporte el campo.

## Migration Plan

No requiere migración de base de datos ni dependencias. Corregir primero contrato de filtro y rangos, luego endpoints/consulta de exportación all y controles UI; mantener exportación actual solo como opción page explícita. Verificar tenant, permisos, límites y exportación antes de habilitar opción completa. Rollback puede ocultar la nueva opción all sin cambiar datos persistidos.
