---
name: Inventra
description: Sistema de inventario con una interfaz clara, editorial y centrada en operaciones.
colors:
  primary: "oklch(0.457 0.24 277.023)"
  primary-foreground: "oklch(0.962 0.018 272.314)"
  background: "oklch(1 0 0)"
  foreground: "oklch(0.145 0 0)"
  card: "oklch(1 0 0)"
  muted: "oklch(0.97 0 0)"
  muted-foreground: "oklch(0.556 0 0)"
  secondary: "oklch(0.967 0.001 286.375)"
  border: "oklch(0.6 0 0)"
  rule: "oklch(0.9 0.006 277)"
  destructive: "oklch(0.577 0.245 27.325)"
  dark-background: "oklch(0.145 0 0)"
  dark-foreground: "oklch(0.985 0 0)"
  dark-card: "oklch(0.205 0 0)"
  dark-primary: "oklch(0.398 0.195 277.366)"
  dark-secondary: "oklch(0.274 0.006 286.033)"
  dark-muted: "oklch(0.269 0 0)"
  dark-border: "oklch(0.6 0 0)"
  dark-rule: "oklch(0.29 0.008 277)"
  portada-dark-violet-300: "#c4b5fd"
typography:
  display:
    fontFamily: "Inter, sans-serif"
    fontSize: "5.25rem"
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: "-0.045em"
  headline:
    fontFamily: "Inter, sans-serif"
    fontSize: "3.75rem"
    fontWeight: 600
    letterSpacing: "-0.035em"
  body:
    fontFamily: "Inter, sans-serif"
    fontSize: "1rem"
  label:
    fontFamily: "Inter, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
rounded:
  base: "0.625rem"
  sm: "calc(0.625rem * 0.6)"
  md: "calc(0.625rem * 0.8)"
  lg: "0.625rem"
  xl: "calc(0.625rem * 1.4)"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.lg}"
    height: "2rem"
  button-outline:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
    height: "2rem"
---

# Design System: Inventra

## Overview

**Creative North Star: «Inventario claro, trabajo en orden»**

La portada y las pantallas de acceso usan una jerarquía editorial sobria para hacer comprensible una herramienta operativa: titulares de alto contraste, contenido alineado a la izquierda y formularios como tarea principal. En acceso, la marca va arriba; el mensaje editorial acompaña al formulario en escritorio y se omite en móvil para priorizar la acción. El morado existente identifica acciones y acentos; la identidad conserva el logo de Inventra.

La interfaz se apoya en superficies planas, bordes discretos y módulos de información legibles, no en efectos decorativos continuos. El mismo shell contiene inicio de sesión, recuperación, restablecimiento y onboarding; cada recorrido conserva su contenido, controles y estados. La muestra de inventario de la portada es explícitamente ilustrativa y usa el cubo del logotipo como unidad: cada caja representa existencias.

**Key Characteristics:**

- Jerarquía tipográfica marcada sobre una base neutral.
- Morado reservado para acciones y énfasis funcional.
- Ejemplos de inventario identificados como ilustrativos, no como datos reales.
- Acceso y onboarding comparten un shell editorial con el formulario como tarea principal.
- El dashboard y la navegación operativa emplean superficies planas, jerarquía clara y métricas separadas por reglas finas.

## Colors

El tema combina el acento morado existente con neutrales de alto contraste; el modo oscuro ajusta las superficies y el acento en `src/app/globals.css`.

### Primary

- `primary` y `primary-foreground` definen el fondo morado y su texto en botones y acentos rellenos.
- `action-text` da color a enlaces, otras acciones de texto, indicadores de foco morados y énfasis. Usa el morado primario en claro y el violeta de la portada (`#c4b5fd`) en oscuro.

### Neutral

- **Fondo y texto**: superficies principales claras y texto oscuro; su inversión está definida por las variables `.dark`.
- **Superficie de tarjeta**: fondo de tarjetas y paneles.
- **Muted**: fondos secundarios y texto auxiliar para jerarquía sin competir con el contenido.
- **Borde** (`border`): contorno de controles, con contraste de al menos 3:1 sobre su superficie.
- **Regla** (`rule`): divisores entre secciones y filas de la portada y el pie. Es más clara que el borde porque no delimita controles.
- **Destructivo**: estado semántico de error, no color decorativo.

## Typography

**Display Font:** Inter (con fallback sans-serif)
**Body Font:** Inter (con fallback sans-serif)

**Character:** Sans serif funcional con títulos compactos y pesados; el texto secundario usa menor contraste para sostener lectura y jerarquía.

### Hierarchy

- **Display** (600, hasta 5.25rem, 1.02): titular principal, reducido en pantallas pequeñas mediante tamaños responsive.
- **Headline** (600, hasta 3.75rem): encabezados de sección y bloques de contenido.
- **Body** (normal, 1rem): lectura general; párrafos de portada pueden usar 1.125rem y mayor interlineado.
- **Label** (500, 0.875rem): navegación y etiquetas de controles; los metadatos usan tamaños menores definidos localmente.

## Layout

La portada usa un contenedor centrado de hasta `80rem`, con padding horizontal de `1.5rem` y `2.5rem` desde `md`. El hero se apila en móvil y adopta dos columnas desde `lg`, manteniendo el texto primero y la representación del inventario después. La cabecera, las secciones y el pie comparten ese contenedor para que sus márgenes coincidan. Las secciones amplían su espacio vertical desde `md`; las capacidades pasan de una columna a dos y, desde `lg`, cada fila alterna un artículo ancho y uno estrecho. No convertir cada contenido en una tarjeta: secciones y listas también se separan con bordes y espacio.

El acceso, onboarding y la demo reutilizan `src/app/(auth)/auth-layout.tsx`: logo arriba, una columna en móvil y composición editorial de dos columnas desde `lg`. El mensaje de marca queda oculto en móvil para que los formularios y acciones sean prioritarios. La creación de empresa conserva un formulario de dos columnas cuando el ancho lo permite.

La navegación de escritorio aparece desde `md`; en móvil se reemplaza por un botón que abre navegación vertical accesible. En la portada, el header comienza visible, se oculta al desplazarse hacia abajo y reaparece al subir; permanece visible con el menú móvil abierto o con foco de teclado dentro. Un botón sol/luna cambia de tema en la portada y junto a notificaciones en dashboard, usando la preferencia persistida por `next-themes`. El pie apila sus grupos en pantallas estrechas y los distribuye en fila desde `sm`.

### Acceso y onboarding

Las cinco rutas comparten marca, espaciado y marco neutral. Recuperación y restablecimiento conservan sus respuestas genéricas y protección de token; crear y seleccionar empresa mantienen sus validaciones y estados. El acento de texto usa violeta claro en modo oscuro.

Los formularios de contraseña conservan el foco mientras esperan. El restablecimiento distingue los datos por corregir de las interrupciones temporales y vacía la contraseña cuando el servidor confirma el cambio.

El acceso mantiene los campos y el foco si la sesión no se puede confirmar. Después de confirmar la cuenta y su contexto de empresa, abre el destino correspondiente.

Al guardar la primera empresa, la confirmación muestra su nombre. Si falla la activación, «Reintentar activación» conserva el foco durante el intento e «Ir a mis empresas» abre el selector.

Si se interrumpe la creación, el formulario conserva los datos y permite reintentar. Si la empresa ya está disponible, el reintento abre el selector.

El selector conserva el foco en la empresa elegida mientras se verifica la sesión y asocia el aviso a ese botón si hay que reintentar. El cambio de empresa y el cierre de sesión redirigen cuando la sesión consultada confirma el resultado.

La demo presenta una acción principal de 44 px de alto y explica la duración del espacio de práctica. Si la solicitud no puede iniciar una demo, conserva acceso a inicio de sesión y contacto como alternativas visibles. El mensaje de cuota indica cuánto esperar para reintentar.

En el inicio de sesión, «Probar la demo» es una acción secundaria para visitantes que pueden iniciar un espacio temporal. En la demo, el aviso de la cabecera muestra la fecha y hora de vencimiento en Lima.

### Dashboard y navegación operativa

El área protegida conserva una navegación lateral con marca y empresa activa, ruta visible en la cabecera y menú móvil desplegable. El resumen usa un título claro, métricas reales en columnas separadas por reglas finas y una sección de alertas; en móvil las métricas pasan a dos columnas. La composición es plana y prioriza lectura y acciones operativas sobre decoración.

Las métricas alinean sus cifras por fila y usan el formato numérico de la aplicación. Cuando hay una vista de origen autorizada, el nombre de la métrica es un enlace subrayado con una zona de activación que cubre la métrica y un contorno visible con teclado.

Las cifras de entradas y salidas enlazan a los movimientos de su tipo y día UTC cuando son positivas y la persona puede ver Reportes. El enlace incluye la cifra y la barra, y su nombre accesible identifica el día y el tipo.

Las cifras de variantes por almacén enlazan a las posiciones con saldo físico positivo del almacén cuando la persona puede ver Reportes. El nombre accesible del enlace identifica la cantidad y el almacén.

Los reportes identifican los filtros aplicados junto al título del resultado. Si el formulario tiene cambios pendientes, un aviso junto a «Ver reporte» indica cómo actualizar la consulta. La tabla y la descarga conservan el alcance aplicado durante la edición.

Stock bajo identifica la cantidad física y el mínimo global del producto. El texto del reporte aclara que la cantidad incluye reservas y unidades en lotes vencidos. En móvil, el SKU aparece debajo del nombre para mantener los dos valores visibles junto al producto.

La valoración interna presenta el importe con sus decimales exactos. Cuando no se puede calcular, muestra «Valoración incompleta» e indica si hay referencias de inventario, costos o saldos de Kardex que requieren revisión.

Cada aviso de valoración abre las posiciones del motivo correspondiente para quien puede consultar Kardex. El diagnóstico permite ver todos los motivos y conserva el filtro al paginar.

El detalle de partidas distingue el costo unitario guardado del costo unitario y total aplicados. Los importes de Kardex se muestran con su permiso de lectura y los costos ausentes se representan con un guion.

Kardex identifica «Secuencia por posición» como el orden inicial. «Fecha» ordena por la fecha registrada del asiento. Los asientos históricos sin secuencia conservan su indicación en la tabla.

El historial abierto desde el diagnóstico identifica el alcance «posición de stock» junto a la acción para volver al Kardex general.

En el diagnóstico de saldos, un enlace obsoleto ofrece la última página disponible. Los enlaces de paginación llevan el foco a la lista de discrepancias.

«Ver en Kardex» abre ese mismo historial desde la fila de Control de stock y desde el encabezado de los lotes de la posición.

«Referencias por revisar» identifica en Control de stock las filas cuyo producto, variante o almacén no se puede comprobar. La fila conserva el saldo visible y omite el menú de operaciones.

## Elevation & Depth

El sistema es principalmente plano: bordes y cambios tonales estructuran secciones. La muestra de inventario del hero es una excepción con sombra amplia teñida de morado; no generalizar esa elevación al resto de paneles.

## Shapes

Los controles usan esquinas suavemente redondeadas derivadas del radio base de `0.625rem`; tarjetas y bloques del hero/CTA usan el escalón amplio (`xl`). Chips informativos pueden ser completamente redondos. Los divisores son finos y rectos; evitar contornos decorativos innecesarios.

## Components

### Buttons

- **Carácter:** controles compactos y claros, con variantes semánticas del componente compartido `src/components/ui/button.tsx`.
- **Shape:** radio por defecto `0.625rem`; la portada ajusta algunos botones a `md`.
- **Primary:** fondo morado y texto primario de contraste; tamaño predeterminado de `2rem` de alto, con tamaños mayores para CTA.
- **Outline:** fondo de superficie y borde neutral; hover usa fondo muted.
- **Hover / Focus:** las variantes aplican transición, estado hover y anillo visible de foco; el activo se desplaza un píxel. Los controles deshabilitados reducen opacidad.

### Navigation

- **Escritorio:** marca con logo y nombre, enlaces discretos muted que subrayan al hover, cambio de tema y acceso destacado como botón.
- **Móvil:** botón de menú con nombre accesible y estado expandido; navegación desplegada en lista vertical, con acceso de ancho completo.
- **Accesibilidad:** conservar etiquetas de navegación, foco visible y controles operables por teclado.
- **Cambio de tema:** control sol/luna con nombre accesible que alterna claro/oscuro; no renderizar un estado de tema falso antes de que `next-themes` se monte.

### Avisos transitorios

Los avisos aparecen debajo de la cabecera en pantallas estrechas y en la esquina inferior derecha en escritorio. Cuando hay un panel modal abierto, el aviso más reciente ocupa una franja centrada encima del panel. La franja se ajusta al alto del aviso y se libera al terminar su presentación.

### Errores de página

Un fallo inesperado usa el mismo margen de la página, un encabezado anunciado y una acción «Reintentar». La consulta vuelve a cargar en la dirección actual y la navegación sigue disponible cuando el fallo se limita al contenido.

Un enlace a un registro no disponible conserva la cabecera y la navegación del panel. El contenido usa el margen de la ficha, un encabezado que identifica el tipo de registro, una instrucción breve y una acción para volver al listado correspondiente.

### Cards / Containers

- **Portada:** secciones amplias delimitadas por reglas. Las capacidades son artículos con regla superior, numeradas en el orden en que se usan y acompañadas de una miniatura fiel a la aplicación.
- **Muestra de inventario:** almacén isométrico y ficha con saldo, kardex y dos movimientos de ejemplo. Cada caja equivale a seis unidades y aparece o se retira con el saldo. La ficha lleva la única sombra prominente del hero. Identificar siempre el contenido como ejemplo.
- **Cubo de inventario:** tres caras planas con los tonos `chart` del tema (`src/components/layout/iso-box.tsx`). Usarlo solo cuando represente existencias o en el cierre de la portada.
- **CTA:** bloque morado de esquinas amplias después de las preguntas, con texto claro y botón claro de 48 px de alto.

### Tablas sin resultados

El aviso se mantiene centrado dentro del ancho visible de la tabla. Los filtros y las acciones disponibles quedan a la vista. El pie se muestra cuando hay páginas y el contador aparece al seleccionar filas visibles.

Al llegar a un extremo de la paginación, el botón usado conserva el foco y el indicador anuncia la página. Tab omite los botones que ya no pueden cambiarla.

Los selectores de filtros muestran «No disponible» si una selección guardada ya no figura entre sus opciones. «Quitar opciones no disponibles» conserva las selecciones válidas y devuelve el foco al selector.

En filtros avanzados, una condición ocupa una fila cuando hay espacio. En un panel estrecho, el campo y el operador se apilan sobre el valor y las acciones. La lista se desplaza verticalmente y mantiene visibles «Añadir filtro» y «Quitar filtros».

Los rangos numéricos muestran «Desde» y «Hasta» e incluyen ambos extremos en la búsqueda. Un campo vacío deja abierto ese extremo. El filtro básico de importes muestra la unidad en el panel y en la vista previa.

Los buscadores de campos encuentran las etiquetas visibles en filtros avanzados y en el panel de orden.

En Control de stock, Lotes y Kardex, el filtro de producto muestra nombre y SKU y permite buscar por ambos. Los filtros de almacén en estos listados y en Movimientos incluyen los almacenes inactivos para consultar el historial.

Los filtros de responsable en Almacenes y Movimientos muestran el nombre completo y el correo de las personas disponibles para distinguir a quienes comparten nombre.

### Selección de filas

Las acciones se agrupan encima de los resultados y pasan a otra línea si el ancho lo requiere. La barra acompaña el desplazamiento por la tabla. «Limpiar selección» y Escape desmarcan todas las filas, incluidas las de otras páginas. La descarga contiene solo las filas seleccionadas visibles y conserva sus marcas.

La fila seleccionada usa un fondo atenuado continuo, incluso en las celdas fijadas.

Al confirmar una eliminación, «Eliminando…» conserva el foco durante el envío. Si falla, el foco pasa al aviso o a «Actualizar lista» cuando hay que revisar la selección. Escape dentro del diálogo conserva las marcas.

La cabecera refleja la dirección de orden recuperada desde la URL. El menú usa «Ascendente» y «Descendente». La descripción accesible de la tabla anuncia todos los criterios en el orden en que se aplican.

Las columnas fijas conservan un fondo opaco. Al recorrer una tabla con teclado, el desplazamiento horizontal mantiene visible el control enfocado junto a esas columnas.

### Tablas anchas

Cuando hay columnas fuera de vista, el marco muestra una indicación breve encima de la tabla. El contenedor tiene un nombre accesible y el indicador de foco rodea el marco para que el contenido desplazable no lo tape. Las flechas recorren las columnas y Tab continúa hacia los controles de la tabla. Si todas las columnas caben, se omiten la indicación y la parada de foco.

### Niveles de stock del producto

El formulario explica el alcance del mínimo y el significado de cero junto a cada campo. La ficha muestra «Alerta desactivada» para un mínimo de cero y «Sin configurar» para un máximo de cero. Un rango incoherente se corrige en el campo «Stock máximo».

Al editar un producto simple, la ayuda indica cuándo se actualizan los valores compartidos con «Estándar» y dónde editar los valores propios.

### Datos del almacén

Las hojas de alta y edición tienen campos etiquetados y un pie visible al desplazar el formulario. En móvil ocupan todo el ancho. Al editar, el nombre identifica el registro en la cabecera y el selector indica si el responsable guardado dejó de estar disponible.

### Jerarquía de categorías

El selector de padre presenta las opciones válidas y permite dejar una categoría en el nivel raíz. Si el padre guardado dejó de ser elegible, el selector muestra su nombre con «no disponible». La edición identifica la categoría por su nombre y devuelve el foco a la acción de la fila al cerrarse.

La baja de categorías explica qué sucede con sus productos y subcategorías. Si una categoría de la selección dejó de estar disponible, el diálogo conserva el resto y enfoca «Actualizar lista» para revisar las filas que siguen seleccionadas.

### Unidades de medida

Las hojas de alta y edición etiquetan el nombre, la abreviación y el estado, y mantienen las acciones visibles en móvil. Si alguna unidad seleccionada está asignada, el diálogo de eliminación conserva la selección e indica que puede desactivarse desde Editar. En el producto se muestra el nombre de la unidad anterior cuando ya no está disponible para nuevas asignaciones.

### Recepción de órdenes de compra

Al recuperar una recepción, el formulario muestra el saldo actualizado junto a la cantidad que se había ingresado. Si una partida ya está completa o se quedó sin lotes, la cantidad sigue visible y el aviso junto al campo indica cómo continuar. El envío se habilita al resolver las cantidades incompatibles.

Si el lote elegido se retira, la partida muestra su nombre guardado con «No disponible» y señala el selector cuando hay alternativas. La cantidad se conserva mientras se elige otro lote.

Si queda pendiente confirmar la recepción, el detalle mantiene visibles las partidas, los lotes y las cantidades. «Reintentar recepción» conserva el foco durante el envío. Un rechazo confirmado devuelve los valores a la edición y la confirmación muestra el enlace al movimiento si la persona puede consultarlo.

Al confirmar una recepción, el estado de la orden, las cantidades y el historial se actualizan juntos. La confirmación conserva el foco.

«Reintentar actualización» lleva el foco al aviso de partidas y lotes. El aviso comunica el resultado y permite continuar con el teclado hacia el reintento o los campos, según corresponda.

### Traslados de stock

La hoja muestra el saldo consultado junto a la cantidad. Tras un rechazo confirmado conserva el borrador y señala el máximo actualizado. Si queda pendiente confirmar el resultado, presenta el mismo traslado para reintentar. Al cerrar, el foco vuelve a la acción de origen.

Si falla la consulta de saldo en un traslado, ajuste o movimiento, «Reintentar consulta» lleva el foco al mensaje de estado. El mensaje anuncia la carga y el resultado, y la hoja conserva las cantidades ingresadas.

En Movimientos, la consulta de lotes mantiene visible el nombre elegido al reintentar. Si el lote deja de estar disponible, el selector lo señala y permite corregir la selección sin perder la cantidad.

Si se interrumpe la confirmación de un ajuste, la hoja identifica la posición y muestra la cantidad final y las reservas solicitadas. «Reintentar el mismo ajuste» confirma la solicitud pendiente al volver a abrir la hoja en la misma pestaña.

### Confirmación de movimientos

La hoja conserva el tipo, las partidas, los almacenes y la referencia si queda pendiente confirmar el registro. «Reintentar el mismo movimiento» mantiene el foco durante la consulta. Al confirmar, «Ver movimiento» abre el registro guardado. «Cerrar» devuelve el foco a la acción de origen.

Si un almacén deja de estar disponible, las hojas de Movimientos y Control de stock mantienen el borrador, señalan el selector afectado y le dan el foco tras el rechazo confirmado. El selector muestra «Almacén no disponible» hasta elegir un reemplazo.

Si se confirma el rechazo de un producto o una variante, la hoja de Movimientos muestra el aviso junto a la partida y conserva las cantidades y las demás partidas. El foco pasa al selector correspondiente o al producto si se necesita cambiar toda la referencia.

Cuando falla la búsqueda de productos o variantes, «Reintentar» conserva lo escrito y devuelve el foco al campo de búsqueda durante la consulta. En Movimientos, el selector de variantes se puede abrir tras un fallo para reintentar desde ahí.

### Proveedores

La cabecera de edición muestra el nombre del proveedor seleccionado. El estado «Inactivo» se indica junto al proveedor en la ficha del producto y en la hoja donde se editan el precio, el plazo y el SKU asociados.

Las hojas de alta y edición conservan los datos y enfocan el error de guardado junto a los botones. Si la conexión se interrumpe durante un alta, «Volver al listado» actualiza los resultados para comprobar si se creó el proveedor.

### Etiquetas del catálogo

El selector permite buscar etiquetas activas y mantiene visibles las asignadas, con «Inactiva» cuando corresponde. Cada etiqueta asignada se puede quitar de forma explícita. En Configuración, la edición identifica la etiqueta y el diálogo de baja conserva la selección cuando hay una asignación vigente.

Si la consulta de etiquetas falla, el selector conserva el texto buscado. «Reintentar» devuelve el foco al buscador y muestra la carga hasta que se recuperen los resultados.

### Campos personalizados

La edición conserva los campos personalizados que la persona dejó intactos. Si una definición se retiró durante la edición, la sección muestra el aviso junto al resto de los campos y permite quitar del borrador los valores afectados.

Las hojas de edición de producto y variante usan todo el ancho en móvil. Si otra persona guarda durante la edición, la hoja conserva el borrador y ofrece abrir los datos guardados en otra pestaña. En la edición de variante, el enlace abre la sección «Variantes». El aviso queda junto a «Guardar» y el enlace recibe el foco cuando esa acción lo tenía.

En el formulario de producto, Categoría y Unidad de medida muestran su estado de carga por separado. Si falla una consulta, el selector conserva la referencia guardada y ofrece reintentar sin cerrar la hoja.

### Opciones de variantes

Al crear o editar una variante, las hojas muestran el estado de carga de las opciones junto a sus selectores. Si falla la consulta, «Reintentar carga de opciones» conserva lo escrito y permite volver a la selección sin cerrar la hoja.

Las hojas de opciones usan todo el ancho en móvil. «Nuevo valor» aparece encima de la lista y se incorpora al guardar. Los valores largos se ajustan al ancho. Si otro guardado cambia la opción, la hoja conserva el borrador y ofrece abrir la sección «Opciones» en otra pestaña. Si un valor sigue referido por una variante, la hoja indica cuál conservar para poder corregir el envío.

El listado identifica «Opción sin nombre» y «Valor vacío» cuando quedaron guardados en versiones anteriores. La generación indica si omitió valores vacíos. Cuando una opción necesita un valor, el diálogo orienta a la sección «Opciones».

El diálogo de generación muestra las combinaciones pendientes al abrirse. En móvil, cada combinación coloca su nombre encima del campo de SKU. Si la lista cambia durante la edición, «Actualizar combinaciones» conserva los SKU editados de las combinaciones que aún están pendientes. Cuando todas tienen variante, el diálogo lo indica.

### Lotes de una posición

«Crear lote» reutiliza el producto, la variante y el almacén de la posición visible. La hoja identifica la variante con su SKU y solicita los datos del lote. La vista ofrece «Ver todos los lotes» para elegir otra posición.

La edición conserva las fechas que la persona dejó intactas. Si una fecha editada entra en conflicto con otra recién guardada, la hoja conserva el borrador y muestra la fecha registrada junto a la acción de guardar.

### Configuración de empresa

El editor permite dejar vacíos los datos de contacto opcionales. Un rechazo del servidor se muestra junto a «Guardar cambios» y conserva lo escrito. El formulario vuelve a mostrar los valores confirmados al guardar.

### Mi cuenta

Los errores de validación se asocian a su campo. Si falla el guardado, el mensaje recibe el foco junto a «Guardar cambios» y el formulario conserva lo escrito. En la demo, los datos de cuenta son de solo lectura.

### Guardado de órdenes de compra

Cuando el alta de un borrador queda pendiente de confirmación, el formulario conserva proveedor, almacén y partidas a la vista. «Reintentar guardado» confirma la misma solicitud y mantiene el foco durante el envío.

En el detalle de un borrador, los cambios locales se resuelven junto a «Guardar borrador» y «Descartar cambios». El envío y la cancelación se habilitan cuando el formulario coincide con la versión guardada que se muestra. Descartar devuelve el foco a «Editar borrador».

Si el proveedor asignado se desactiva, el selector conserva su nombre con la indicación «Inactivo» y muestra cómo corregir el campo. Descartar una sustitución devuelve al selector el proveedor del borrador guardado.

Si no se confirma el envío o la cancelación, el detalle actualiza el estado de la orden. Cuando sigue en borrador, el aviso junto a las acciones recibe el foco y permite revisar el estado antes de volver a intentarlo.

### Filtros de alertas

Alertas y Notificaciones comparten el selector de tipo y su botón «Filtrar». En Notificaciones, el conteo de «Sin leer» corresponde al tipo seleccionado y la campana cuenta los avisos de todos los tipos. La acción de lectura colectiva explicita su alcance cuando hay un filtro.

La confirmación colectiva se refiere a las alertas activas al guardar. Si un aviso visible se resolvió o fue retirado, la interfaz anuncia el cambio y actualiza la lista y el contador. Si la acción aún tenía el foco, este vuelve al filtro activo o al listado.

La campana actualiza el conteo tras confirmar cambios de inventario o vencimiento que afectan las alertas. La confirmación de la operación aparece de forma independiente.

Si el contador falla, la campana muestra un guion y conserva el enlace a Notificaciones. Cuando falta la confirmación de una lectura, el aviso se asocia al botón desde el que se puede reintentar.

### Filtros de reportes

El tipo de reporte y sus filtros comparten una sola acción «Ver reporte». Los campos se apilan en pantallas estrechas. Las fechas muestran la zona UTC y aparecen al elegir Movimientos. Los resultados y el enlace CSV corresponden a la última consulta aplicada.

Una exportación en curso continúa al paginar. Si se aplica otra consulta o se sale del reporte, se cancela la preparación del CSV anterior.

Movimientos muestra su selector de tipo junto a las fechas UTC. Una consulta abierta desde el resumen muestra ambos filtros y conserva el resultado aplicado al paginar o exportar.

Stock actual y Por almacén muestran el selector «Saldo». Al filtrar por existencias físicas, el resultado identifica esa condición junto al almacén seleccionado.

En el reporte de movimientos, el número de lote aparece debajo del almacén y enlaza a su Kardex cuando la persona tiene permiso de lectura. El detalle de partidas presenta el SKU junto al nombre de variante.

En las tablas, la acción que inicia una descarga muestra «Preparando CSV…» y conserva el foco. Mientras se comprueba la sesión, la tabla deshabilita las demás acciones de exportación. Al terminar, vuelven a estar disponibles.

Salir de la tabla cancela la entrega de su CSV. Paginar dentro de la tabla conserva el alcance elegido al iniciar la exportación.

Mientras se aplican filtros, paginación u orden, «Exportar» muestra «Actualizando resultados…». El menú y la exportación de la selección vuelven a estar disponibles al actualizarse la tabla.

### Filtros de auditoría

«Desde (Lima)» y «Hasta (Lima)» acotan el listado por día. Comparten la acción «Filtrar» con la entidad, la acción y el identificador del registro. Los campos se apilan en pantallas estrechas. «Historial del registro» abre la consulta de todas sus fechas y acciones.

### Adjuntos históricos

La ficha coloca el nombre y el tamaño a la izquierda y la acción de descarga a la derecha. El foco se conserva durante la descarga y el aviso de error aparece en la fila del archivo. Al recuperar el listado con el teclado, el foco pasa a «Adjuntos» y desde ahí se puede continuar hacia los archivos.

Si la ficha recibe metadatos incompletos, ofrece reintentar el listado. Antes de guardar un archivo, comprueba que la respuesta corresponde al adjunto solicitado.

Salir de la ficha o cambiar de registro cancela la descarga pendiente.

### Invitaciones

Usuarios muestra los enlaces «Miembros» e «Invitaciones» a quienes pueden invitar. Cada fila identifica el correo, el rol, el estado y la fecha correspondiente. El formulario conserva correo y rol si falla el envío y muestra el motivo junto a la acción de reintento.

«Quitar de la empresa» se muestra a quienes pueden eliminar membresías. El diálogo explica el efecto sobre el acceso antes de confirmar y ofrece «Actualizar lista» si algún miembro seleccionado ya no está disponible.

La ficha del enlace de invitación usa el marco de acceso. Un fallo temporal ofrece reintentar desde la misma ficha. «Cambiar de cuenta» conserva el enlace para continuar con el correo invitado.

### FAQ

- Acordeón de filas separadas por bordes; cada pregunta es un botón de ancho completo con `aria-expanded` y panel asociado.

## Do's and Don'ts

### Do:

- **Do** usa el tema semántico y sus valores existentes; respeta tanto las variables claras como `.dark`.
- **Do** conserva el nombre y logo de Inventra y usa el morado para énfasis funcional.
- **Do** apila hero y navegación en móvil; preserva foco visible, nombres accesibles y estados expandidos.
- **Do** etiqueta los datos de muestra como ilustrativos y mantiene su aclaración.

### Don't:

- **Don't** inventes testimonios, métricas ni claims comerciales.
- **Don't** abras el registro público. La portada ofrece la demo temporal como acción principal cuando está configurada, junto al inicio de sesión y al contacto existente.
- **Don't** introduzcas ondas animadas, gradientes decorativos, vidrio ni cuadrículas uniformes de tarjetas en esta dirección de portada.
- **Don't** generalices la sombra del hero ni sustituyas los colores del tema por la paleta de otra marca.
