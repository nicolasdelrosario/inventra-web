## 1. Reglas de lote

- [x] 1.1 Validar tenant, producto, variante y almacén para los lotes recibidos en movimientos; exigir lote explícito cuando `hasLots` y bloquear ajustes/transferencias directas de stock para esos productos; verificar casos válidos e inválidos con pruebas de integración.
- [x] 1.2 Ajustar contratos/formularios de creación para que metadatos de lote no establezcan un saldo inicial utilizable; verificar que crear metadata no modifica stock y que el saldo inicia con entrada registrada.
- [x] 1.3 Sincronizar transferencias con lote origen/destino conservando número y trazabilidad sin reubicar la fila de lote origen; verificar saldo y referencias con transferencia parcial y total.
- [x] 1.4 Impedir salida mayor al saldo disponible del lote y edición de cantidades fuera de movimientos; verificar que errores revierten stock, lote e historial.

## 2. Preservación e integración

- [x] 2.1 Proteger borrado de lote con saldo o historial y conservar referencias históricas; verificar rechazo de borrado y actualización descriptiva sin alterar cantidad.
- [x] 2.2 Definir la auditoría de lotes, referencias y saldos existentes como gate de solo lectura previo al despliegue; documentar que cualquier reconciliación requiere aprobación.
- [x] 2.3 Verificar escenarios multiempresa y autorización conforme a `validar-aislamiento-multiempresa` y `asegurar-acceso-y-membresias`, y ejecutar `pnpm typecheck` y `pnpm lint`; crear pruebas focalizadas si no existe infraestructura específica.

Nota: la auditoría sobre datos existentes no se ejecuta durante desarrollo. No se consultó ni modificó ninguna base real; la auditoría de solo lectura queda como gate previo al despliegue.
