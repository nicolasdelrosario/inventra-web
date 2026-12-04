# Design

El servicio agrupa las cantidades entrantes por variante en el destino. Compara esa suma con el saldo al adquirir los bloqueos de las posiciones, antes de modificar cantidades. Así, la capacidad informada corresponde al saldo registrado aunque varias partidas compartan destino. La actualización de un lote comprueba además su propio saldo bloqueado, incluso si procede de datos históricos inconsistentes.

El conflicto usa la respuesta `409` y el mensaje ya admitido por las hojas de movimiento, transferencia y recepción. La transacción compartida revierte los cambios de la operación y el formulario conserva los datos para corregirlos. El límite coincide con los campos enteros de existencias y Kardex.

En el formulario de recepción, el aviso entra en el área visible después de un rechazo, sin mover el foco del control activo. Los mensajes de los tres formularios permiten partir nombres largos.
