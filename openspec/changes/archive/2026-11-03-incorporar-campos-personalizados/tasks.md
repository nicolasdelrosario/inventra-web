## 1. Definiciones y valores

- [x] 1.1 Diseñar definiciones opcionales de productos con tipos texto, número, fecha y booleano; verificar el contrato y la validación de cada tipo.
- [x] 1.2 Implementar administración de definiciones solo para administradores y aislamiento por tenant; verificar denegación para otros roles y acceso cruzado.

## 2. Dominio aislado

- [x] 2.1 Diseñar definiciones y valores según el contrato aprobado, sin asumir EAV ni editor avanzado; verificar consultas/escrituras por tenant en pruebas.
- [x] 2.2 Implementar validación servidor de valores por tipo y captura/consulta en productos; verificar valores válidos e inválidos y compatibilidad con los campos nativos.
- [x] 2.3 Impedir cualquier cambio de tipo y la eliminación de definiciones con valores; verificar que se rechazan y los datos permanecen intactos.
  Verificado el trigger de inmutabilidad y la FK `RESTRICT` al aplicar la migración real en PostgreSQL 17 aislado; la actualización de tipo incompatible fue rechazada.

## 3. Verificación

- [x] 3.1 Añadir pruebas de validación, permisos, preservación e aislamiento; ejecutar `pnpm lint`, `pnpm typecheck` y el runner focalizado disponible.
  Verificación: `pnpm --config.verify-deps-before-run=false lint` y `typecheck` pasaron, además de las pruebas focalizadas.
