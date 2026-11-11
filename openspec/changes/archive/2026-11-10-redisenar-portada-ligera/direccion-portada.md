# Dirección de la portada

**Propósito:** una página comercial que permita comprender Inventra y decidir cómo conocerlo, sin inventar evidencia comercial.

**Dirección:** composición editorial inspirada en la jerarquía y presentación tangible de Coral, traducida a la identidad morada y componentes de Inventra; sin copiar la marca ni el contenido de la referencia. Se rechazan ondas animadas, gradientes decorativos, vidrio y cuadrículas uniformes de tarjetas.

**Primer pantallazo:** cabecera visible con marca y acceso; contenido alineado a la izquierda y representación de inventario a la derecha en escritorio, apilados en móvil. La representación se identifica expresamente como ejemplo.

**Recorrido:** propuesta clara, ejemplo de operación, explicación de capacidades verificables, preguntas y contacto. Conservar `#features`, inicio de sesión y contacto por WhatsApp nombrado; el registro y la demo siguen cerrados.

**Ligereza:** contenido visible por defecto, sin canvas continuo ni animaciones que dependan del desplazamiento; JavaScript solo para interacciones necesarias y respeto de movimiento reducido.

**Línea base:** capturas locales `.playwright-mcp/redesign-before-390.png` y `.playwright-mcp/redesign-before-1440.png`. En servidor de desarrollo, navegación con `networkidle`, 38 recursos iniciados como scripts, 1 419 653 bytes transferidos de recursos `.js`, 432 nodos DOM y un canvas, en ambos tamaños. Las cifras son de desarrollo, una muestra y dependen de caché y herramientas; no equivalen a una medición de producción.

**Comparación observada:** en el mismo navegador y servidor de desarrollo, con `networkidle`, después se observaron 35 recursos iniciados como scripts, 1 266 356 bytes transferidos de `.js`, 456 nodos DOM en móvil y 455 en escritorio, y ningún canvas. Es una sola muestra, sensible a caché, recarga y herramientas de desarrollo: no representa una mejora medida en producción ni un benchmark de tiempo de respuesta.
