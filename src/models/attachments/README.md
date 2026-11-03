# Worker de adjuntos

En cada despliegue que habilite adjuntos, ejecutar un proceso dedicado y supervisado junto a la API:

```sh
node --import tsx src/models/attachments/worker.ts
```

Este comando necesita el código fuente, su configuración TypeScript y `tsx`, declarado como dependencia de desarrollo; la imagen del worker debe incluirlos antes de habilitar adjuntos.

Configurar en el proceso `DATABASE_URL`, `S3_REGION` y `S3_BUCKET` junto a las credenciales/endpoint privados requeridos por el adaptador. Mantener `S3_ALLOWED_BUCKETS` con todos los buckets históricos que aún aparezcan en adjuntos o tombstones; quitar un bucket hace fallar sus DELETE y deja jobs reintentándose. El proceso reconcilia cargas `pending` de más de una hora y procesa `attachment_object_cleanup_queue`; usa `FOR UPDATE SKIP LOCKED`, leases de cinco minutos y backoff en fallos. Debe mantenerse activo y reiniciarse automáticamente por el supervisor. Si se detiene, el trabajo durable se reanuda al reiniciarse.

`attachment_object_cleanup_queue.attempts` es la generación de claim: se incrementa atómicamente al tomar el job, y cada resultado actualiza solo si aún coincide esa generación. El backoff usa esa generación; no se incrementa al completar. Se omiten jobs en el máximo de PostgreSQL `integer` (2.147.483.647) para evitar overflow; ese estado requiere intervención operativa y no tiene retry automático.

La cola es intencionalmente una tabla de tombstones: después de cada DELETE exitoso conserva el bucket/key y programa otro intento en 24 horas, ya que un PUT que quedó pausado podría terminar después de que el worker borró el objeto. Las 24 horas son una cadencia de reintento, no una garantía de borrado dentro de ese plazo: la limpieza es eventual y no tiene cota temporal. No purgar tombstones ni reciclar object keys. Esto causa crecimiento permanente de una fila por objeto y tráfico S3 periódico; el progreso depende del worker y del acceso a buckets históricos. En buckets S3 versionados `DeleteObject` puede solo crear un delete marker; no garantiza la eliminación física de versiones anteriores y esta implementación no las purga.

`drizzle-kit export` representa las tablas, constraints e índices, pero no genera la función y los triggers SQL que hacen inmutable `bucket_name`. Esa garantía existe únicamente cuando se aplica `db/migrations/20261102_private_attachments.sql`; el export/bootstrap de pruebas no la instala ni la verifica. La migración se probó en bases desechables y se aplicó a la base local recreada; la tarea de almacenamiento permanece incompleta hasta validar el despliegue migrado.

La descarga mantiene un lock de fila mientras el adaptador lee y bufferiza el objeto; el adaptador aborta esa operación a los 15 segundos. El lock serializa el caso GET/DELETE sin tocar storage con una URL pública o permitir que la cola borre un objeto en uso. No se sustituye por un periodo de gracia, porque una pausa del proceso podría excederlo y reintroducir la carrera.

El total de tombstones crece por diseño y no mide por sí solo una incidencia. Comprobar retrasos con `SELECT count(*) FROM attachment_object_cleanup_queue WHERE available_at < now() - interval '10 minutes';`, generaciones agotadas con `SELECT count(*) FROM attachment_object_cleanup_queue WHERE attempts = 2147483647;` y cargas pendientes con `SELECT count(*) FROM attachments WHERE status = 'pending' AND created_at < now() - interval '1 hour';`. Valores persistentes o crecientes requieren revisar el supervisor y la conectividad/credenciales de DB y S3; no purgar ni modificar filas sin un procedimiento aprobado.
