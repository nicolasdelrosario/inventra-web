## 1. Filtros

- [x] 1.1 Unificar el identificador canónico `tagIds` entre parsers, formularios y consultas, manteniendo compatibilidad deliberada si hay URLs existentes; verificar filtro por una y varias etiquetas.
- [x] 1.2 Corregir procesamiento de rangos numéricos completos y parciales, incluyendo precio en céntimos; verificar límites inclusivos, límite único, entrada decimal y valores inválidos con pruebas.
- [x] 1.3 Implementar mapeos explícitos para campos relacionales avanzados por listado y rechazo claro de campos no admitidos; verificar que no se ignoran filtros ni se construyen referencias inválidas.

## 2. Exportación segura

- [x] 2.1 Mantener modo exportar página y selección con alcance identificado; verificar que solo contienen las filas esperadas con paginación manual.
- [x] 2.2 Añadir exportación de todos los resultados mediante consulta del servidor que reutilice filtros, tenant y permisos, aplicando límite documentado de 1.000 filas; verificar conjunto completo hasta el límite y señalización al excederlo.
- [x] 2.3 Escapar CSV y neutralizar fórmulas incluyendo prefijos whitespace/tab/CR/LF, comprobando comillas y separadores; verificar con pruebas unitarias de celdas y archivo.
- [x] 2.4 Ejecutar pruebas focalizadas de filtros y CSV, `pnpm test`, `pnpm typecheck`, `pnpm lint` y `pnpm build`; validar con PostgreSQL desechable y Playwright que las exportaciones respetan permisos y no incluyen registros ajenos, incluso con IDs cruzados.
