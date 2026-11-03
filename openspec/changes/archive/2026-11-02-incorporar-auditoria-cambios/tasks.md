## 1. Contrato y permisos

- [x] 1.1 Revisar `asegurar-acceso-y-membresias`, `validar-aislamiento-multiempresa` y `asegurar-kardex-e-historial`; instrumentar solo productos, empresas, membresías y movimientos, y restringir lectura a administradores autorizados. Verificar cobertura y denegación de otros roles.
- [x] 1.2 Mantener la ausencia de purga automática mientras no exista política de retención aprobada; verificar que no se eliminen eventos por antigüedad.

## 2. Registro seguro

- [x] 2.1 Añadir esquema aditivo para eventos y mecanismo transaccional reutilizable en mutaciones; verificar rollback de negocio si falla la escritura de auditoría.
- [x] 2.2 Instrumentar productos, membresías/usuarios, empresas y movimientos en sus servicios; verificar actor autenticado en mutaciones de usuario y actor de sistema explícito en operaciones automáticas aplicables, además de acción, entidad, before/after y fecha. Confirmar que ninguna ruta cubierta persiste eventos sin actor.
- [x] 2.3 Aplicar minimización/redacción estricta de secretos y valores sensibles, incluidos campos desconocidos o anidados; verificar que no aparezcan en persistencia ni respuestas. Para actualizaciones de empresas y productos, incluir solo `changedFields` de enums fijos calculados desde before/after persistidos, y omitir valores textuales.

## 3. Consulta y verificación

- [x] 3.1 Añadir consulta de auditoría con autorización en servidor y filtro tenant, sin duplicar movimientos/kardex; verificar casos cross-tenant y no duplicación.
- [x] 3.2 Añadir pruebas de cobertura por entidad, confirmar el runner configurado y ejecutar `pnpm lint` y `pnpm typecheck`; completar pruebas PostgreSQL desechables de cambios textuales, no-cambio, redacción en persistencia/respuesta, actor y rollback.
