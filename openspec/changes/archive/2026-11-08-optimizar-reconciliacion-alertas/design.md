## Context

`InventoryAlertsService.reconcile` adquiere un advisory lock transaccional por empresa, obtiene condiciones mediante dos lecturas completas (stock bajo y lotes con stock) y luego consulta y muta alertas individualmente por condición. `list` reconcilia antes de leer alertas, enlazando el estado de lectura por `companyId` y `userId`. El dashboard deriva el total de alertas activas de la lista cuando el rol permite verlas.

## Goals / Non-Goals

**Goals:** reducir el número de viajes a base de datos y trabajo repetido por candidato; preservar transacción, coordinación por empresa, idempotencia y semántica inmediata en cada lectura.

**Non-Goals:** introducir TTL, caché que posponga el recálculo, proceso en background, cambiar reglas/ventanas de alertas, permisos, APIs o esquema sin justificación adicional.

## Decisions

- Consolidar la lectura de alertas existentes de la empresa y hacer operaciones de persistencia por conjuntos o lotes en vez de select/insert/update por cada condición. Mantener el bloqueo y el límite transaccional actuales hasta que una alternativa demuestre la misma serialización e integridad. Alternativa descartada: eliminar el bloqueo para paralelizar, pues permitiría carreras en la reconciliación.
- Conservar la lectura por usuario como una consulta posterior filtrada conjuntamente por empresa y usuario. La reconciliación compartida no debe borrar ni mover lecturas personales; al reactivar una condición resuelta elimina sus lecturas para que vuelva a mostrarse como no leída, conforme a la implementación vigente.
- Mantener los filtros de empresa en las lecturas, actualizaciones, inserciones y resolución; revisar restricciones únicas existentes como defensa ante concurrencia. No ampliar el ámbito del tenant para optimizar consultas.
- Medir comparación antes/después con fixture o conjunto determinista documentado de productos activos/inactivos, stock y lotes, y registrar número de candidatos, consultas y volumen. Informar resultados observados; no establecer umbrales temporales sin medición representativa.
- Hacer que el dashboard consuma el resultado consistente de la reconciliación que ya usa para mostrar alertas; conservar la omisión del conteo para roles sin permiso. No añadir una reconciliación separada para la métrica.

## Risks / Trade-offs

- [Cambios por conjuntos pueden alterar resolución/reactivación o `lastTriggeredAt`] → probar condiciones nuevas, persistentes, resueltas y reaparecidas, así como ejecuciones repetidas.
- [Procesamiento en lotes puede exceder límites de parámetros con grandes volúmenes] → medir volúmenes reproducibles y elegir una estrategia acotada compatible con la transacción, sin perder candidatos.
- [Dos usuarios pueden consultar simultáneamente] → verificar que el bloqueo por empresa sigue abarcando la reconciliación completa y que el estado de lectura permanece independiente por usuario.
- [Consultas agregadas podrían mezclar empresas] → pruebas con datos de dos tenants y comprobación explícita de filtros de empresa en cada fase.

## Migration Plan

Sin migración de esquema prevista. Desplegar la optimización junto con pruebas de regresión; rollback mediante reversión del cambio de código. Confirmar durante implementación si la estrategia elegida requiere cualquier ajuste de datos o esquema; si así fuera, detener y proponerlo por separado.
