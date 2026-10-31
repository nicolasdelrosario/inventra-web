## 1. Operaciones trazables

- [x] 1.1 Adaptar `/stocks/adjust` para mantener el contrato de saldo final, calcular el delta bajo transacción y registrar movimiento/partida/kardex; verificar aumento, disminución, saldo inicial cero y no-op idempotente.
- [x] 1.2 Adaptar transferencias directas a un único flujo de movimiento y stock; verificar ambos almacenes y referencias de origen/destino.
- [x] 1.3 Validar cantidades enteras, límites de reserva y disponibilidad en ajustes, movimientos y transferencias; verificar rechazo sin escrituras parciales.
- [x] 1.4 Serializar las claves afectadas en orden determinista; verificar concurrencia de transferencias sin saldo negativo ni consumo de reservas.

## 2. Integración y diagnóstico

- [x] 2.1 Integrar creación de movimiento, partidas, stock, lotes aplicables y kardex en una transacción; verificar rollback de movimiento/partida/stock ante fallo inyectado al escribir kardex.
- [x] 2.2 Definir la auditoría de datos existentes fraccionarios, reservas y diferencias stock/historial como gate de solo lectura previo al despliegue; cualquier reparación requiere aprobación.
- [x] 2.3 Verificar aislamiento tenant con integración, permisos de servidor en las rutas modificadas con prueba de rol, y ejecutar `pnpm typecheck` y `pnpm lint`.

Nota: no se consultó ni modificó ninguna base real. La auditoría de datos existentes queda pendiente como gate previo al despliegue.
