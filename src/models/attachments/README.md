# Adjuntos históricos

El módulo solo permite consultar y descargar adjuntos existentes con autorización de lectura y aislamiento por empresa. No ofrece carga ni eliminación, y no debe ejecutarse ningún worker de limpieza de objetos.

Se conservan la tabla `attachments`, `attachment_object_cleanup_queue`, sus migraciones y la configuración S3 para mantener los datos históricos. No borrar ni purgar filas, tombstones, objetos o buckets como parte de esta retirada. `S3_BUCKET` y `S3_ALLOWED_BUCKETS` deben seguir incluyendo los buckets referenciados por adjuntos que se deban descargar.
