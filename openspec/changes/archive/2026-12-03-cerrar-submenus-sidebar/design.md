## Context
Los grupos se implementan con el `Collapsible` existente basado en Radix y el estado exclusivo local de `SidebarMain`.

## Goals / Non-Goals
- Corregir la causa efectiva del fallo sin alterar rutas ni permisos.
- Probar interacción real sin acceder a bases o usuarios reales.
- No cambiar persistencia ni introducir dependencias salvo necesidad demostrada.

## Decisions
- En Chromium, `/dashboard/operaciones/movimientos` → abrir Inventario → Atrás → Adelante deja Operaciones con `aria-expanded=false`. El estado inicial solo lee la URL al montar el sidebar compartido.
- A 390 px, seguir Productos desde el panel cambia la URL y conserva abierto el diálogo. Cerrar el panel a partir de la navegación del enlace conserva la interacción propia de enlaces, incluida la apertura en otra pestaña.
- Encapsular la elección manual del grupo en la ruta actual. Ante un cambio de ruta, usar el grupo de destino y seguir permitiendo que se cierre en la misma URL.
- Mantener las primitivas Radix y las transiciones vigentes. Validar el resultado en Chromium con Playwright CLI.
