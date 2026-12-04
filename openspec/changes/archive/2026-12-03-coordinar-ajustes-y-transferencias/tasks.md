## 1. Servicios y formularios

- [x] 1.1 Reproducir y corregir la inversión de bloqueos entre ajuste y movimiento.
- [x] 1.2 Consultar saldo de una posición autorizada y calcular unidades transferibles con el criterio de lotes vigente.
- [x] 1.3 Mostrar referencias de saldo y conservar la hoja al corregir errores.

## 2. Verificación

- [x] 2.1 Verificar concurrencia, reservas, lotes elegibles y saldos desactualizados en PostgreSQL.
- [x] 2.2 Probar ajustes y transferencias en navegador local y ejecutar las comprobaciones del proyecto.

La prueba concurrente reprodujo el bloqueo mutuo original y pasó con el orden corregido. PostgreSQL verificó el saldo por empresa, las reservas y la exclusión de lotes vencidos. En la compilación de producción local se provocaron cambios de saldo con ambas hojas abiertas y se completaron las operaciones tras corregirlos. Pasaron lint, chequeo de tipos, compilación, la suite base y las integraciones focalizadas.
