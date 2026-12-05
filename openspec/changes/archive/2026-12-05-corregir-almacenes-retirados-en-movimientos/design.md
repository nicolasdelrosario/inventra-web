## Context

Movimientos y Transferir stock comparten la comprobación de almacenes y cada hoja verifica su clave antes de tratar un rechazo como confirmado. El caso de un destino inactivo ya tiene un código específico. Cuando falta una referencia, ambas hojas reciben un error genérico.

## Decisions

- Emitir un conflicto distinto para origen y destino al comprobar las filas bajo bloqueo. Usar la misma respuesta para una referencia ausente o ajena a la empresa.
- Leer el código solo después de confirmar la clave de la solicitud. Asociar ese aviso a la ubicación enviada y distinguir una selección retirada de un origen inactivo con saldo.
- Compartir la comprobación de selección entre las dos hojas. Mantener visible el estado «Almacén no disponible» y permitir elegir otra ubicación mientras se conservan los demás datos.

## Trade-offs

Si ambas ubicaciones faltan, el servidor devuelve primero el problema de origen. La hoja también comprueba ambas selecciones con su lista de almacenes actualizada.
