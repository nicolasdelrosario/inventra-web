# Design

## Context

La portada compone header, hero, funcionalidades, CTA, FAQ y footer en `src/components/layout/`. El canvas del hero ejecuta animación continua y varias secciones dependen de revelados. El contrato global de experiencia y las protecciones existentes se mantienen.

## Goals / Non-Goals

**Goals:** aplicar una composición editorial Coral adaptada a Inventra, mejorar la sensación de ligereza y documentar el diseño implementado; hacer que el header reaparezca al subir y añadir el control compartido de tema en los dos shells acordados.

**Non-Goals:** modificar dashboard, autenticación, API, reglas de inventario o introducir precios y testimonios sin respaldo.

## Decisions

- Sustituir la composición centrada y ondas por una primera pantalla asimétrica con contenido y una representación de inventario con datos sintéticos identificados. Alternativa descartada: mantener el canvas y limitar su frecuencia, ya que conservaría la dirección rechazada.
- Usar componentes y tokens existentes con superficies claras y morado, sin alterar la paleta global del dashboard. Alternativa descartada: cambios globales de tema por su alcance.
- Renderizar contenido estático por defecto y reservar JavaScript para interacción necesaria; sin animación continua ni contenido dependiente del scroll. Alternativa descartada: una nueva biblioteca de animación.
- Mantener enlaces y CTA verificables, sin demo disponible; documentar el sistema visual terminado en `DESIGN.md`, no como sustituto de revisión de implementación.
- En portada, conservar el header en el flujo sticky, ocultarlo tras desplazamiento descendente y mostrarlo tras desplazamiento ascendente. Mantenerlo visible con menú móvil abierto o foco de teclado dentro; respetar movimiento reducido.
- Reutilizar `next-themes` existente para un botón sol/luna tanto en `Header` como en `AppHeader`, al lado de notificaciones. `setTheme` de next-themes conserva la preferencia con su almacenamiento existente; no añadir estado ni persistencia paralelos.
- Medir el antes y después en el mismo navegador y contexto, describiendo métricas observadas y limitaciones sin inferir mejoras cuantitativas no medidas.

## Risks / Trade-offs

- [Ejemplos confundidos con datos reales] → rotularlos como ilustrativos y no atribuirlos a clientes.
- [Reducir JS no resuelve otros costes globales] → limitar afirmaciones al alcance medido y señalar dependencias globales remanentes.
- [Estilos afectan otras rutas] → mantener cambios en la portada y comprobar acceso y dashboard cuando se toquen componentes compartidos.
