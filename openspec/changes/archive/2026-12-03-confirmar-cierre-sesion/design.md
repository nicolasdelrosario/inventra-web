# Design

## Decisions

- Convertir el error devuelto por Eden en un fallo de la mutación, igual que al iniciar sesión y cambiar de empresa.
- Usar la notificación de error del producto. Ante éxito, limpiar las consultas y reemplazar la página para descartar el estado cliente del espacio anterior.
