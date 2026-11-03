## Context

Ver `proposal.md` y `specs/auditoria-cambios/spec.md`. El esquema no define una tabla de auditoría. Los movimientos guardan empresa y responsable, y kardex tiene su propio propósito de historial de inventario. La API registra controladores de dominio Elysia.

## Goals / Non-Goals

**Goals:**
- Hacer consistente la captura transversal de cambios cubiertos y el acceso de solo lectura protegido.
- Mantener el registro de auditoría distinto de los movimientos de inventario.

**Non-Goals:**
- Definir retención o borrado automático sin política aprobada.
- Registrar cuerpos de request completos o credenciales.

## Decisions

- Capturar auditoría en el límite de servicio de las mutaciones de dominio y dentro de la transacción de negocio, en vez de depender de eventos de interfaz que pueden omitirse.
- Establecer el actor desde el usuario autenticado en cada operación autenticada; cuando una mutación automática aplique, registrar un actor de sistema explícito. No aceptar eventos sin actor ni reemplazar una identidad ausente por un valor genérico.
- Registrar una forma estructurada de entidad/acción y valores anterior/posterior con allowlist/redacción de secretos, no snapshots indiscriminados de filas.
- Limitar la lectura a administradores autorizados mediante permisos comprobados en servidor y filtros `companyId`; la protección no depende de ocultar navegación.
- Aplicar minimización y redacción estricta antes de persistir, con pruebas que demuestren que secretos o valores sensibles no aparecen en eventos ni respuestas.
- Mantener los eventos del kardex como fuente del historial de cantidades, añadiendo auditoría de la mutación cuando aplique sin fabricar una segunda operación de stock.
- No fijar retención hasta decisión de negocio/legal.
- Paginar la lectura con cursor keyset estable `(created_at, id)` en ambas direcciones, conservando la precisión de microsegundos de PostgreSQL en el cursor; no imponer un máximo de páginas ni ampliar el acceso fuera del tenant autorizado.

## Risks / Trade-offs

- [Riesgo] Una ruta de mutación no instrumentada crea huecos de auditoría → [Mitigación] inventariar las rutas y añadir pruebas de cobertura por entidad antes de completar.
- [Riesgo] Snapshot sensible filtrado → [Mitigación] allowlist de campos y pruebas de redacción para contraseñas, tokens y secretos.
- [Riesgo] Fallo de escritura de auditoría bloquea mutaciones → [Mitigación] mantener transacción atómica y mostrar error recuperable, sin perder cambios silenciosamente.

## Migration Plan

Crear almacenamiento aditivo y no modificar registros de kardex históricos. No establecer retención ni migrar historial no disponible.
