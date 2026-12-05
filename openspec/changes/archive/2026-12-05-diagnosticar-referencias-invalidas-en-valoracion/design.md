# Design

La consulta compartida utiliza las relaciones de producto, variante y almacén de Control de stock. Al clasificar una posición de saldo positivo da prioridad a las referencias inválidas y consulta el último asiento solo con una posición verificable. El diagnóstico proyecta los identificadores y nombres de las relaciones autorizadas.

El Resumen distingue las referencias que requieren revisión de las diferencias de costo o Kardex. El diagnóstico indica que el saldo de Kardex está pendiente de validar y conserva el enlace directo a la fila de stock de la empresa para quien tenga permiso. El enlace al historial requiere una posición completa y válida.
