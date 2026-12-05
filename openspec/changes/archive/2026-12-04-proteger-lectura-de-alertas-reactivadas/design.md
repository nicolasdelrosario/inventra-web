# Design

La lectura individual envía `expectedLastTriggeredAt` como fecha ISO con milisegundos. El servicio compara la revisión bajo el bloqueo de alertas del tenant y devuelve `409` si el aviso está resuelto o se reactivó. Cada reactivación avanza la fecha guardada al menos un milisegundo, incluso si comparte la hora del reloj con la activación anterior. Actualizar los datos de una alerta que sigue activa conserva su fecha de activación y sus lecturas.

Ante un conflicto, la interfaz explica el cambio y actualiza la lista y el contador. La persona puede confirmar el aviso vigente después de verlo. La acción «Marcar todas como leídas» conserva el alcance de todas las alertas activas al ejecutarse.
