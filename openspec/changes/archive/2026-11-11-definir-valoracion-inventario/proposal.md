## Why

La especificación vigente exige omitir el valor del inventario hasta acordar fórmula y semántica. Se aprueba valoración de control interno para las pymes usuarias; no será una cifra contable, tributaria ni una valorización financiera oficial.

## What Changes

- Calcular costo promedio ponderado en céntimos por variante y almacén, según entradas valorizadas y salidas al promedio vigente.
- Conservar costo en transferencias: descargar al promedio del origen e ingresar ese costo al destino.
- No reconstruir ni inventar costos históricos. Si existe saldo positivo sin historial monetario completo, mostrar valoración incompleta y omitir el total.
- Evitar saldos monetarios negativos: las salidas no superan existencias y asignan el costo proporcional del saldo vigente, redondeado a céntimos.
- Actualizar la especificación principal y habilitar la métrica solo como control interno.

## Capabilities

### New Capabilities
- Ninguna.

### Modified Capabilities
- `dashboard-y-reportes`: proponer condicionalmente una métrica de valoración, sin reemplazar el requisito vigente de omitirla antes de acuerdo.

## Impact

Impacto en Kardex, movimientos y dashboard/reportes. No requiere migración ni altera saldos actuales; los datos legados sin costo permanecen sin valorar.
