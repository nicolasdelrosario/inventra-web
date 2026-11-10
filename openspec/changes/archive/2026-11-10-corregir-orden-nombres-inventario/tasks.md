# Tasks

## 1. Ordenación por nombres

- [x] 1.1 Mapear IDs de columna Producto y Almacén a nombres relacionados en stock, lotes y kardex.
- [x] 1.2 Probar orden ascendente/descendente, filtros por ID, paginación y tenant con datos aislados.
- [x] 1.3 Verificar orden histórico predeterminado de Kardex por inspección de la rama existente; la ruta de exportación no se modificó y conserva la tabla/servicio existentes.

## 2. Verificación

- [x] 2.1 Ejecutar pruebas focalizadas (`pnpm test`), lint focalizado, `pnpm typecheck` y `pnpm build`.

## Evidencia QA aislado

- Chromium con nombres UUID-invertidos: 12/12 casos Producto/Almacén × stock/lotes/Kardex × ascendente/descendente devolvieron los nombres visibles en el orden esperado.
- En las tres vistas, `page=2&perPage=1` devolvió la fila esperada y `productId=<UUID de Zeta>` dejó solo Zeta. La empresa QA Other devolvió estado vacío en las tres vistas.
- Sin sort explícito, Kardex conserva su rama existente de orden histórico (los servicios no cambiaron esa lógica); la exportación no se editó ni se ejecutó como descarga.
- Las pruebas de integración PostgreSQL de la suite global se omiten si no se configuran sus URLs desechables; la evidencia de arriba se obtuvo en DB local aislada.

## Workflow follow-up

- Validar y archivar OpenSpec; revisar diff y crear commit acotado sin push.
