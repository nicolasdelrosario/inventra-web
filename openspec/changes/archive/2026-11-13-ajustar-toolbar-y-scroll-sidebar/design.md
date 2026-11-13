# Design

## Contexto

Las toolbars `DataTableToolbar` y `DataTableAdvancedToolbar` comparten estructura responsive y ambas usan `DataTableViewOptions`. El botón ya incluye `ml-auto`; en anchura estrecha este margen deja el control separado de las acciones. El layout protegido envuelve contenido en un flex con `min-h-screen`, dentro de un `SidebarInset` que en escritorio añade margen vertical de 8px.

## Decisiones

- Controlar el margen automático del botón con el breakpoint de contenedor usado por ambas toolbars: sin margen en disposición apilada, margen automático en disposición amplia. No cambiar tamaños ni variantes.
- Sustituir la altura mínima viewport duplicada del wrapper del dashboard por crecimiento flex (`flex-1`), dejando que el contenido real determine la altura y siga desbordando cuando corresponda.

## Verificación

Lint y typecheck; inspección de callers compartidos y pruebas focalizadas disponibles. No se cambia el componente sidebar ni su scroll.
