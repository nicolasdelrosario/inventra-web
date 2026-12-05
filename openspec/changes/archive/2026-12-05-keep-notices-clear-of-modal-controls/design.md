## Context

El proveedor global de Sonner anuncia avisos tanto en la cabecera móvil como en la esquina inferior derecha de escritorio. Las hojas y los diálogos se montan a través de portales y pueden ocupar esas mismas zonas.

## Goals / Non-Goals

- Mantener utilizables los campos y las acciones de los paneles modales durante el aviso.
- Usar la región accesible existente y conservar su duración.

## Decisions

- Centrar el primer aviso encima del panel modal. Reservar el alto real de la tarjeta, el margen y el área segura superior de la pantalla.
- Limitar la observación al contenedor de avisos. Los estilos compartidos detectan la presencia de un panel y ajustan sus límites dentro de la pantalla.

## Risks / Trade-offs

- El panel puede desplazarse al aparecer o desaparecer el aviso. El formulario sigue siendo desplazable y conserva el campo activo.
