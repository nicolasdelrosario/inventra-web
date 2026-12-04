## Why
Los submenús se cierran al pulsar su grupo, pero el estado puede quedar desfasado al cambiar de URL. En móvil, el panel permanece encima de la página después de seguir un enlace.

## What Changes
- Verificar y corregir alternancia de apertura/cierre, exclusividad, accesibilidad de teclado, animación y reduced motion.
- Sincronizar el grupo visible con la ruta hija en enlaces e historial. Cerrar el panel móvil al seguir un enlace y ofrecer un control de cierre visible.
- Usar una lista semántica en la navegación y anunciar el enlace actual.
- Cubrir navegación, historial y teclado en Chromium con la demo sintética.

## Impact
- Sidebar de navegación y pruebas frontend; sin cambios de persistencia ni datos.
