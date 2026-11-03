## Context

Ver `proposal.md` y `specs/adjuntos/spec.md`. No se identifican tablas, rutas ni almacenamiento de adjuntos. El dominio ya cuenta con IDs de producto, proveedor, movimiento y orden, todos asociados a empresa.

## Goals / Non-Goals

**Goals:**
- Separar metadatos y acceso autorizado del contenido binario, resolviendo la empresa propietaria de cada entidad al acceder.
- Evitar publicación permanente y limpiar almacenamiento si la operación queda incompleta.

**Non-Goals:**
- Publicar objetos o configurar credenciales/infraestructura concretas en esta propuesta.

## Decisions

- Usar almacenamiento privado compatible con S3 y metadatos que referencien una clave privada de objeto; no persistir URLs públicas como autoridad de acceso.
- Aceptar PDF, PNG y JPEG hasta 10 MB; inspeccionar la firma además del MIME declarado y verificar permiso de lectura o escritura de la entidad y tenant en cada operación.
- Mantener cleanup compensatorio: la persistencia del objeto y metadatos puede requerir compensación porque no comparten transacción de base de datos.
- Conservar cada cleanup job como tombstone durable incluso después de un `DeleteObject` exitoso y programar el siguiente intento a 24 horas. Ese intervalo es una cadencia, no una garantía temporal de borrado. Un PUT remoto pausado puede terminar después de la limpieza inicial; las keys nunca se reutilizan y la publicación `ready` requiere que siga existiendo la fila `pending`.
- Mantener leases y `SKIP LOCKED` para coordinar workers; un fallo conserva backoff. La limpieza es eventual y sin cota temporal, requiere supervisor permanente y permisos en todos los buckets históricos referenciados.
- Fencing de escritura sin columna nueva: `attempts` funciona como generación monotónica de claim, incrementada atómicamente mientras el job está bloqueado; success/backoff actualizan solo por `(id, generation)` y no cambian la generación. El timestamp de lease solo agenda disponibilidad, no identifica al dueño.
- Backoff exponencial usa la generación reclamada. Para evitar overflow del PostgreSQL `integer`, no se reclaman jobs en `2.147.483.647`; ese excepcional estado requiere intervención operativa y ya no se reintenta automáticamente.
- No purgar ni reciclar tombstones/keys: el coste aceptado es crecimiento permanente de una fila por objeto y una petición S3 periódica por tombstone.
- En buckets S3 versionados, `DeleteObject` puede crear únicamente un delete marker; no se promete ni implementa purga física de versiones anteriores.
- Evitar almacenar contenido en rutas estáticas servidas públicamente.

## Risks / Trade-offs

- [Riesgo] Archivo objeto creado pero metadatos fallan → [Mitigación] borrar objeto en fallo y probar cleanup.
- [Riesgo] PUT tardío termina después de un cleanup exitoso → [Mitigación] tombstone permanente que repite DELETE cada 24 horas; su éxito es eventual, no tiene límite temporal y depende de worker/supervisor, permisos S3 y disponibilidad del bucket histórico.
- [Trade-off] Tombstones permanentes acumulan filas y tráfico S3 indefinidamente; se acepta para cerrar la carrera sin una ventana temporal finita que pudiera volver a dejar huérfanos.
- [Límite] En storage versionado, DELETE periódico no borra versiones históricas; para borrado físico se requeriría política/operación S3 de versiones fuera de este alcance.
- [Riesgo] MIME declarado por cliente falsificado → [Mitigación] inspeccionar firma y validar contra PDF, PNG y JPEG permitidos.
- [Riesgo] Acceso indirecto por ID de entidad → [Mitigación] resolver entidad y empresa en cada operación antes de tocar storage.

## Migration Plan

No hay objetos existentes que migrar. Selección del storage y política de despliegue deben preceder a configurar infraestructura; no incluir secretos ni endpoints de máquina en repositorio.
