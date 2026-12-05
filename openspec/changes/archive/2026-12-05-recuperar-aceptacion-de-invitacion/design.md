## Context

La ficha consulta el enlace y la sesión activa desde el navegador. La ruta de acceso ya admite regresar a una invitación después del inicio de sesión.

## Decisions

- Separar los estados de verificación pendiente, enlace inválido, fallo temporal e invitación confirmada. Usar la sesión devuelta por la comprobación vigente antes de ofrecer la aceptación.
- Reutilizar el cierre de sesión y su limpieza de caché para volver a iniciar sesión con el enlace de origen.
- Reiniciar la ficha al cambiar de enlace, cancelar las lecturas anteriores y conservar el foco en el control mientras se espera. Al recuperar la verificación con teclado, trasladar el foco al encabezado del resultado.
