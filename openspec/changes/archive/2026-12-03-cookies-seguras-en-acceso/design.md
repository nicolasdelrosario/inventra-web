# Design

## Decisions

- Usar el analizador de booleanos de texto de Zod. Tratar el valor vacío igual que una variable ausente.
- Compartir opciones de emisión con `Secure` en producción, en solicitudes HTTPS o al activar `COOKIE_SECURE`. Determinar el protocolo desde la solicitud que recibe la aplicación.
- Conservar `HttpOnly`, `SameSite=Lax`, la ruta raíz y las duraciones actuales de ocho horas para cuentas y dos horas para demo.
