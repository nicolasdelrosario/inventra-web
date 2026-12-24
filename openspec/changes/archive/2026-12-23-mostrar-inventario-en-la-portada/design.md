## Context

La dirección aprobada es editorial y plana, con morado funcional, sin gradientes, vidrio, ondas ni tarjetas uniformes. El logotipo es un cubo isométrico.

## Decisions

- **El cubo del logotipo es la unidad de inventario.** Cada caja representa seis unidades. Así el dibujo comunica un dato en lugar de decorar.
- **Lógica separada del dibujo.** `inventory-sample.ts` calcula saldos y límites sin React y se prueba de forma directa. El componente cliente solo pinta el estado.
- **SVG con los tonos del tema.** Evita imágenes, canvas y dependencias nuevas. Las cajas existen siempre y una transición CSS las muestra u oculta, así que el HTML inicial está completo.
- **Divisores con `rule`.** `border` se oscureció para cumplir 3:1 en los contornos de controles. Los divisores no son controles y usan un tono más claro. El cambio se limita a la portada y al pie.
- **Capacidades en anchos alternos.** Desde `lg` cada fila combina un artículo ancho y otro estrecho, sin convertirlos en tarjetas.

## Risks

- La muestra añade un componente cliente. Es pequeño, no consulta datos y sustituye contenido que ya existía.
