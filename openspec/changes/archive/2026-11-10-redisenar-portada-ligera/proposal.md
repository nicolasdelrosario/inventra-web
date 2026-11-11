# Proposal

## Why

La portada actual no refleja la referencia Coral solicitada y depende de efectos que la hacen sentirse pesada. Falta documentar la dirección visual y mostrar de forma concreta el funcionamiento real de Inventra.

## What Changes

- Rediseñar `/` con composición editorial inspirada en Coral, identidad morada de Inventra y componentes existentes, sin copiar marca ni textos de la referencia.
- Sustituir ondas de canvas y animaciones decorativas por una experiencia ligera; mostrar una representación identificada como ejemplo de operaciones reales.
- Mantener navegación y acceso visibles desde el inicio; al desplazarse, ocultar el header al bajar y mostrarlo al subir. Añadir cambio de tema sol/luna en portada y dashboard junto a notificaciones, conservando la preferencia entre rutas.
- Corregir acciones de demo no disponible y conservar el contacto por WhatsApp explícito.
- Crear `DESIGN.md` a partir del resultado implementado y documentar la dirección de la portada.
- Verificar experiencia y accesibilidad en móvil y escritorio, y comparar evidencia de carga o ejecución antes y después sin prometer cifras no medidas.

### Criterios de aceptación

- La portada abre con marca, navegación, propuesta clara y representación del producto; se adapta sin desbordamiento en 390 y 1440 píxeles.
- El header está visible al inicio, se oculta al bajar y reaparece al subir; no se oculta con el menú móvil abierto ni mientras contiene foco de teclado.
- Un botón sol/luna cambia entre tema claro y oscuro en la portada y junto a notificaciones en dashboard; la selección persiste al navegar entre ambas vistas.
- No existe un CTA que prometa una demo accesible cuando está deshabilitada; WhatsApp se identifica antes de salir.
- Se elimina el canvas animado de la portada; el contenido permanece visible sin depender de animaciones y respeta movimiento reducido.
- `DESIGN.md` describe el sistema resultante y la portada se revisa visualmente en ambos tamaños.
- Portada y dashboard se verifican en 390/1440 píxeles y en ambos temas; los controles de navegación y tema son accesibles por teclado.
- Registro público, sesiones, separación por empresa y reglas de inventario permanecen intactos. No se añaden afirmaciones comerciales sin respaldo.

## Capabilities

### New Capabilities

### Modified Capabilities

- `experiencia-global`: visibilidad inicial de navegación y claridad de acciones de demostración, rendimiento percibido y representación honesta del producto.

## Impact

La ruta `src/app/page.tsx`, sus componentes en `src/components/layout/`, configuración de contenido y documentación visual. Sin cambios de esquema, APIs, permisos o reglas de inventario; sin nuevas dependencias previstas.
