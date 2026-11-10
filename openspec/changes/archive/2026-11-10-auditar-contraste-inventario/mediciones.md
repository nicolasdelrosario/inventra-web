# Mediciones de contraste de inventario

## Método

Chromium, cuenta administradora y una fila sintética por vista en PostgreSQL y servidor aislados. Se examinaron stock, lotes y kardex a 390 y 1440 px en temas claro y oscuro. En cada navegación se desactivaron transiciones y animaciones antes de alternar la clase `dark` para medir el estado final, no un fotograma intermedio.

Para cada muestra se compusieron en un canvas los fondos calculados de los ancestros sobre blanco y después el color calculado del texto; los canales sRGB resultantes se transformaron a luminancia relativa WCAG y se calculó `(L1 + 0.05) / (L2 + 0.05)`. Se omitieron elementos con opacidad de ancestro distinta de 1 o imagen de fondo. Los colores son valores RGB de 8 bits, por lo que los cocientes son aproximados.

## Resultados

| Muestra                                             | Vistas                | Claro: texto / fondo; ratio        | Oscuro: texto / fondo; ratio       | Anchos     |
| --------------------------------------------------- | --------------------- | ---------------------------------- | ---------------------------------- | ---------- |
| Título, primer encabezado y primera celda con texto | Stock, lotes y kardex | `#0a0a0a` / `#ffffff`; **19.80:1** | `#fafafa` / `#0a0a0a`; **18.97:1** | 390 y 1440 |
| Texto secundario «Variante QA»                      | Kardex                | `#737373` / `#ffffff`; **4.74:1**  | `#a1a1a1` / `#0a0a0a`; **7.66:1**  | 390 y 1440 |
| Texto del control lateral de inventario             | Las tres vistas       | `#0a0a0a` / `#fafafa`; **18.97:1** | `#fafafa` / `#171717`; **17.18:1** | 1440       |

Estas muestras de texto superan 4.5:1. La medición inicial, descartada, ocurrió durante la transición y no representa los colores finales.

## Seguimiento de permisos

Con Chromium y sesión `viewer` en la empresa sintética, stock y lotes cargaron dos filas; no apareció columna/trigger de acciones por fila ni botones de escritura. Kardex redirigió a inicio de sesión por falta de permiso. En una pasada separada, `clerk` vio solo Transferir en stock y Editar en lotes; `admin` accedió a las tres vistas. No se enviaron mutaciones HTTP; se mantuvieron las verificaciones `requirePermission` existentes.

## Corrección y nueva medición de controles

El hallazgo previo de borde bajo 3:1 confirmó los tokens compartidos `--border` y `--input` como causa. Se aumentaron ambos tokens en los dos temas, se ajustó el hover oscuro de botones y selects outline para que no se mezcle con su contorno, y se corrigió el grupo de búsqueda de filtros (borde opaco, placeholder/icono legibles y foco visible).

Con Chromium, datos sintéticos y transiciones desactivadas, se midieron los controles de las tres rutas a 390 y 1440 px, en ambos temas:

| Control/estado                                    |       Claro |      Oscuro | Cobertura                                                                  |
| ------------------------------------------------- | ----------: | ----------: | -------------------------------------------------------------------------- |
| Contorno de filtros de columna en reposo          |  **3.95:1** |  **3.49:1** | Stock, lotes, Kardex                                                       |
| Contorno de filtros en hover                      |  **3.62:1** |  **4.50:1** | Botón compartido medido en stock; mismo componente/token en las tres rutas |
| Texto e icono de filtros                          | **19.80:1** | **13.19:1** | Stock, lotes, Kardex                                                       |
| Indicador de foco del filtro                      |  **3.74:1** |  **4.48:1** | Stock, lotes, Kardex; foco de teclado (`:focus-visible`)                   |
| Borde del grupo de búsqueda en popover, en reposo |  **3.64:1** |  **3.49:1** | Stock, lotes, Kardex                                                       |
| Placeholder e icono de búsqueda                   |  **4.74:1** |  **4.61:1** | Stock, lotes, Kardex                                                       |
| Indicador de foco del grupo de búsqueda           |  **3.74:1** |  **4.13:1** | Stock, lotes, Kardex; input enfocado por teclado                           |

Los botones de paginación deshabilitados aparecen con `opacity: 0.5` en las tres vistas; WCAG exime los componentes inactivos de los mínimos de contraste. Se verificó estado y opacidad, no se aplicó umbral a esos controles.

## Límites

La muestra incluye filtros de columna, búsqueda de filtro, iconos asociados, foco, hover y paginación deshabilitada; no es un inventario píxel a píxel de todos los iconos/badges, todos los controles de acción, errores de validación ni todos los estados de carga. No se afirma conformidad global WCAG. Repetir la pasada visual en futuros cambios del tema o de estos componentes.
