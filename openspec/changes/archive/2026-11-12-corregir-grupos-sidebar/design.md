## Context

`SidebarMain` renderiza cada elemento como un enlace y añade un control separado para expandir sus hijos. Las rutas de los elementos padre coinciden con la ruta de su primer hijo, por eso pulsar el nombre navega en vez de desplegar.

## Goals / Non-Goals

**Goals:**
- Usar un único control accesible para expandir o contraer cada grupo y conservar los enlaces de sus hijos.
- Preservar estado activo, apertura inicial, filtrado por rol y comportamiento del sidebar colapsado.

**Non-Goals:**
- Cambiar rutas, permisos, etiquetas, orden de navegación o el diseño general del sidebar.

## Decisions

- Los elementos con hijos se renderizan como `CollapsibleTrigger` con apariencia de botón; su nombre, icono e indicador alternan el grupo sin navegar.
- El estado abierto se controla con un único id de grupo; abrir uno reemplaza el anterior y el grupo activo se inicializa abierto.
- El indicador visual queda dentro del mismo botón para evitar dos controles con la misma acción. El primitive de Collapsible aporta estado expandido accesible y soporte de teclado.
- Los elementos sin hijos conservan `Link`; los enlaces hijos permanecen sin cambios.

## Risks / Trade-offs

- [Un enlace padre podía servir como atajo a su primer hijo] → se elimina solo en grupos con subopciones, cuyos destinos siguen disponibles como enlaces hijos.

## Migration Plan

No requiere migraciones ni cambios de datos; revertir el cambio restaura el comportamiento anterior.
