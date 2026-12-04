# Design

El diagnóstico parte de las posiciones con stock, lotes con saldo o historial secuenciado de la empresa activa. Compara contra cero cuando falta el stock y conserva `null` en la respuesta para distinguir la ausencia. La suma de lotes se calcula en PostgreSQL y viaja como texto antes de aplicar la representación numérica exacta existente. Los identificadores y las claves de diagnóstico se conservan.

La vista «Diagnóstico de saldos» usa una lista paginada con motivo, producto, variante, almacén y saldos comparables. Utiliza el mismo permiso de lectura que Kardex. Los enlaces a stock y lotes aplican sus permisos de lectura. Las etiquetas se consultan dentro de la empresa activa y solo para la página seleccionada.
