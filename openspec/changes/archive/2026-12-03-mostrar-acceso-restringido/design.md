# Design

## Decisions

- Distinguir sesión inválida de permiso ausente en `verifySession`. En el segundo caso, redirigir a una página protegida del mismo dashboard sin cargar datos de la sección restringida.
- Usar la composición plana de Inventra y un enlace al Resumen. El aviso no lleva información del destino original ni parámetros en la URL.
- Hacer que Auditoría use su permiso de lectura en el mismo guard. Conservar sus mensajes para errores de filtros y datos para usuarios autorizados.
