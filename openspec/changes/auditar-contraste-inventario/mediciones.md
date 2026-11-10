# Mediciones parciales de contraste

## Método

Chromium, cuenta administradora y una fila sintética por vista en PostgreSQL y servidor aislados. Se examinaron stock, lotes y kardex a 390 y 1440 px en temas claro y oscuro. En cada navegación se desactivaron transiciones y animaciones antes de alternar la clase `dark` para medir el estado final, no un fotograma intermedio.

Para cada muestra se compusieron en un canvas los fondos calculados de los ancestros sobre blanco y después el color calculado del texto; los canales sRGB resultantes se transformaron a luminancia relativa WCAG y se calculó `(L1 + 0.05) / (L2 + 0.05)`. Se omitieron elementos con opacidad de ancestro distinta de 1 o imagen de fondo. Los colores son valores RGB de 8 bits, por lo que los cocientes son aproximados.

## Resultados

| Muestra | Vistas | Claro: texto / fondo; ratio | Oscuro: texto / fondo; ratio | Anchos |
|---|---|---|---|---|
| Título, primer encabezado y primera celda con texto | Stock, lotes y kardex | `#0a0a0a` / `#ffffff`; **19.80:1** | `#fafafa` / `#0a0a0a`; **18.97:1** | 390 y 1440 |
| Texto secundario «Variante QA» | Kardex | `#737373` / `#ffffff`; **4.74:1** | `#a1a1a1` / `#0a0a0a`; **7.66:1** | 390 y 1440 |
| Texto del control lateral de inventario | Las tres vistas | `#0a0a0a` / `#fafafa`; **18.97:1** | `#fafafa` / `#171717`; **17.18:1** | 1440 |

Estas muestras de texto superan 4.5:1, pero no constituyen una auditoría completa de contraste. En stock y lotes no se encontró una muestra `.text-muted-foreground` dentro de la fila sintética. No se midieron bordes o iconos de controles, estados hover/foco/deshabilitado, badges, otras filas ni contraste sobre imágenes. Tampoco se probaron roles restringidos en esta medición. La medición inicial, descartada, ocurrió durante la transición y no representa los colores finales.

## Seguimiento de permisos

Con Chromium y sesión `viewer` en la empresa sintética, stock y lotes cargaron dos filas (incluida `Alpha Product`); no apareció columna/trigger de acciones por fila ni botones de ajuste, transferencia o creación. El acceso a Kardex redirigió a iniciar sesión porque viewer no tiene permiso de lectura de Kardex. Una sesión `admin` accedió a stock, lotes y kardex. Esta prueba verifica affordances y lectura en viewer/admin, no las mutaciones HTTP ni el rol clerk; estas quedan fuera de esta evidencia.

Una pasada exploratoria de controles se descartó: seleccionó el selector de empresa (no un control de tabla) y forzó la clase de tema durante la navegación. Sus colores 1:1 no representan un estado verificado. Permanecen pendientes medidas fiables de bordes/iconos, foco/hover/deshabilitado y un control en cada tema.

## Controles de filtro: hallazgo

En el Chromium real, con tema claro/oscuro cambiado por el atajo de tema de la aplicación y sin transiciones, los botones de filtro «Producto»/«Almacén» de stock se midieron por sus tokens calculados. En claro el borde es `oklch(0.922 0 0)` (`#e5e5e5` aproximado) sobre `#ffffff`: **1.26:1**. En oscuro el borde usa blanco al 15 % (`--input`) sobre la superficie oscura; incluso contra el fondo más claro de la superficie `#171717`, su contraste es aproximadamente **1.5:1**. Ambos quedan por debajo de 3:1 si ese contorno es necesario para identificar el límite del control (WCAG 1.4.11). Es un hallazgo de diseño confirmado, no una afirmación de incumplimiento de todos los componentes: la medida no cubrió foco/hover, y no se verificó si todos los filtros conservan una señal alternativa suficiente sin el borde. Se requiere revisar/reforzar tokens de contorno de control y repetir la medida tras el ajuste.

La pasada inspeccionó como control los filtros de stock, no todos los controles de lotes/Kardex. No se midió contraste de iconos ni de estados hover/foco/deshabilitado. Por tanto, la auditoría permanece abierta y requiere corrección de contorno y una verificación posterior completa.
