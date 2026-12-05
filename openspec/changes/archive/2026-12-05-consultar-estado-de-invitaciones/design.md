## Context

La empresa ya conserva las fechas de creación, aceptación, anulación y vencimiento de las invitaciones. La página de Usuarios cuenta con un listado de miembros independiente.

## Decisions

- Incorporar navegación entre Miembros e Invitaciones en Usuarios para quienes tengan permiso de envío. La consulta del servidor selecciona solo correo, rol, identificador y fechas necesarias para identificar el estado.
- Mostrar la fecha correspondiente al estado en hora de Lima. Paginar por creación descendente con desempate por identificador.
- Mantener una sola hoja de envío en la cabecera. Mostrar errores junto a los controles y conservar el foco durante la espera y el reintento.
