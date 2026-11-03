## Context

Ver `proposal.md` y `specs/dashboard-y-reportes/spec.md`. La capacidad `dashboard-y-reportes` se apoyará en la página de dashboard, que contiene placeholders, y en la ruta de reportes declarada, para la que no se encontró página. Hay modelos de stock, lotes, movimientos, kardex y un helper/proceso de filtros-exportación en preparación.

## Goals / Non-Goals

**Goals:**
- Usar consultas del servidor que respeten `companyId` y filtros validados.
- Reconciliar definiciones de reportes con las operaciones canónicas de inventario, evitando cálculos divergentes.

**Non-Goals:**
- Rediseñar la interfaz visual.
- Publicar métricas de ventas, facturación o finanzas que no proceden de datos aprobados.

## Decisions

- Construir las consultas sobre las fuentes de stock/movimientos/kardex existentes, no duplicar saldos en una tabla de dashboard.
- Reutilizar filtros y convenciones de exportación de `corregir-filtros-y-exportacion`; asegurar equivalencia entre filas mostradas y exportadas.
- Definir cada métrica mediante fórmula y dimensiones antes de hacerla visible. La cifra de valor de inventario queda desactivada hasta aprobar fórmula y semántica de costo.
- Limitar las métricas del dashboard a conteos de productos, almacenes y alertas activas, más productos cuyo stock total está por debajo del mínimo global configurado.
- Mantener el alcance de consultas filtrado por empresa desde servidor, validando almacén/producto en el tenant en lugar de confiar en filtros cliente.

## Risks / Trade-offs

- [Riesgo] Consultas agregadas lentas en grandes inventarios → [Mitigación] medir con datos representativos y optimizar consultas antes de introducir caché.
- [Riesgo] Stock y kardex divergen por operaciones → [Mitigación] usar `unificar-operaciones-inventario` y `asegurar-kardex-e-historial` como prerequisitos.
- [Riesgo] Exportar conjunto distinto al filtrado → [Mitigación] compartir validación de filtros y probar paridad de filas.

## Migration Plan

No se prevé nueva tabla de métricas. No se requiere migración de datos; cualquier agregado persistido futuro requiere justificación y propuesta separada.

## Open Questions

- Alinear formatos (CSV ya en corrección, PDF/Excel mencionados en README) con la capacidad real aprobada en `corregir-filtros-y-exportacion`; no prometer formatos no implementados.
