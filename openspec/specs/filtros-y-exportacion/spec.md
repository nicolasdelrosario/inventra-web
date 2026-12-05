# Filtros y exportación Specification

## Purpose

Esta capacidad define filtros coherentes para listados paginados y exportaciones CSV que explicitan su alcance, respetan permisos y protegen a quien abre el archivo.

## Requirements

### Requirement: Filtros coherentes y verificables

El sistema MUST aplicar los filtros de forma coherente entre interfaz, URL, consulta y conteo, incluidos campos relacionados y etiquetas. Los rangos numéricos MUST usar límites inclusivos y respetar el único límite informado. Al cambiar operador, el estado MUST conservar o adaptar el valor a su formato válido sin emitir datos incompatibles. Los controles MUST preservar la precisión numérica, incluidos los decimales permitidos para importes.

#### Scenario: Filtrar por etiquetas
- **WHEN** se aplica un filtro por una o más etiquetas existentes
- **THEN** el listado MUST devolver registros asociados con al menos una de las etiquetas seleccionadas y mantener el mismo identificador de parámetro en cliente y servidor

#### Scenario: Filtro de campo relacionado
- **WHEN** se aplica un filtro avanzado a un campo relacional permitido en el listado
- **THEN** el sistema MUST resolverlo sobre la relación declarada o rechazarlo explícitamente, sin generar una consulta inválida ni ignorar silenciosamente el filtro

#### Scenario: Rango numérico parcial o completo
- **WHEN** se filtra por un rango numérico con dos límites o con uno vacío
- **THEN** el resultado MUST respetar el intervalo inclusivo o el único límite definido y mantener exactitud para campos monetarios en céntimos

#### Scenario: Cambiar filtro numérico escalar a rango
- **WHEN** se cambia un filtro numérico con valor escalar a «Está entre»
- **THEN** la interfaz MUST representar el valor como rango de dos posiciones conservando el valor escalar como límite y dejando vacío el otro extremo

#### Scenario: Cambiar filtro numérico rango a escalar
- **WHEN** se cambia un filtro numérico de rango a un operador escalar
- **THEN** la interfaz MUST representar el valor como escalar sin enviar un arreglo incompatible

#### Scenario: Rango vacío
- **WHEN** ambos límites de un filtro numérico de rango están vacíos
- **THEN** el filtro MUST permitir que el usuario complete cualquiera de los límites y MUST NOT aceptar valores no numéricos ni debilitar la validación del servidor

#### Scenario: Filtros serializados o recibidos por URL
- **WHEN** se carga un filtro numérico desde parámetros de URL o el backend procesa un filtro
- **THEN** los rangos válidos MUST conservar sus dos posiciones (incluidos extremos vacíos) y valores malformados MUST seguir siendo rechazados

#### Scenario: Precisión decimal en filtros monetarios
- **WHEN** se carga o edita un límite monetario decimal en un filtro numérico
- **THEN** el control MUST mostrar y conservar el mismo valor numérico sin redondearlo ni convertirlo a un formato inválido para un campo numérico

#### Scenario: Buscar con límites fuera de la página visible
- **WHEN** una persona escribe un límite fuera del mínimo o máximo de la página visible en el modo básico, avanzado o por comandos
- **THEN** el control SHALL guardar el límite en la URL. El listado, su conteo y el CSV de resultados SHALL aplicar esa condición a todos los registros autorizados en el alcance actual.

#### Scenario: Editar límites de forma independiente
- **WHEN** se modifica o vacía un límite numérico, incluso si el otro límite es cero
- **THEN** el control SHALL mostrar y aplicar ambos valores tal como están definidos. Un extremo vacío SHALL dejar la condición abierta y un intervalo invertido SHALL devolver cero coincidencias.

#### Scenario: Comparar límites numéricos con una columna entera
- **WHEN** se aplica un límite numérico decimal a una cantidad entera o un límite supera el máximo que almacena la columna
- **THEN** la consulta SHALL aplicar la comparación inclusiva sin convertir el parámetro a un entero incompatible con el límite.

### Requirement: Exportaciones CSV con alcance explícito
El sistema MUST distinguir la exportación de la página actual, todos los resultados que cumplen los filtros y filas seleccionadas. Las modalidades completas MUST usar exactamente el mismo tenant, permisos y conjunto de filtros que el listado, sin limitarse inadvertidamente a filas de la página cargada.

#### Scenario: Exportar página actual
- **WHEN** se solicita exportar la página visible
- **THEN** el archivo MUST contener únicamente las filas de esa página, el interfaz MUST identificar este alcance y el nombre del archivo MUST incluir el número de página

#### Scenario: Exportar resultados filtrados
- **WHEN** se solicita exportar todos los resultados filtrados
- **THEN** el archivo MUST incluir todas las coincidencias autorizadas, dentro de límites de tamaño declarados, y el nombre del archivo MUST identificar los resultados. Si la descarga se completa sin truncamiento, el aviso SHALL indicar la cantidad de filas con el singular o plural que corresponda.

#### Scenario: Exportar selección
- **WHEN** se solicita exportar filas seleccionadas
- **THEN** el archivo MUST contener únicamente filas seleccionadas visibles/autorizadas según el contrato del listado y el nombre del archivo MUST identificar la selección

### Requirement: CSV seguro y límites comunicados
El sistema MUST escapar correctamente delimitadores, comillas y saltos de línea, neutralizar valores que una hoja de cálculo interprete como fórmulas y comunicar cualquier límite o truncamiento en vez de presentar un archivo incompleto como completo.

#### Scenario: Celda con fórmula
- **WHEN** un valor exportado comienza con un carácter que permite ejecución de fórmula en hojas de cálculo
- **THEN** el CSV MUST neutralizarlo sin perder el contenido textual y mantener el archivo válido

#### Scenario: Límite alcanzado
- **WHEN** la cantidad de filas supera el límite de exportación permitido
- **THEN** el sistema MUST informar el truncamiento y el límite al descargar y MUST incluir ambos datos en el nombre del archivo

### Requirement: Privacidad de filtros y exportaciones
Las consultas y exportaciones MUST restringirse a la empresa activa y permisos de servidor, conforme a `validar-aislamiento-multiempresa` y `asegurar-acceso-y-membresias`. El servidor MUST limitar las filas de exportación completa a las columnas de datos autorizadas del listado.

#### Scenario: Identificador de otra empresa en filtros
- **WHEN** un filtro o solicitud de exportación referencia entidades ajenas
- **THEN** el sistema MUST omitirlas o rechazar la solicitud sin revelar información entre empresas

#### Scenario: Rol sin permiso para el listado
- **WHEN** un usuario solicita exportar un listado para el cual no tiene permiso de lectura
- **THEN** el servidor MUST rechazar la solicitud sin devolver sus filas

#### Scenario: Columnas autorizadas del listado
- **WHEN** una persona exporta todos los resultados de una tabla a la que tiene acceso
- **THEN** el servidor MUST enviar únicamente los valores exportables de las columnas de datos para ese recurso, con las listas de etiquetas u opciones reducidas a sus textos exportados

### Requirement: Controles de listados adaptables al espacio disponible
Las barras compartidas de filtros y acciones, y la navegación de tablas asociada, MUST permanecer utilizables sin desbordamiento horizontal ni controles comprimidos en los anchos soportados.

#### Scenario: Viewport estrecho
- **WHEN** una persona usa un listado a 320px o 390px de ancho
- **THEN** filtros, acciones y controles de tabla MUST reacomodarse para ser visibles, operables y no provocar desbordamiento horizontal del contenedor

#### Scenario: Viewport intermedio con sidebar
- **WHEN** el listado se muestra a 768px con sidebar abierto
- **THEN** los controles MUST adaptarse al ancho restante y seguir siendo alcanzables sin superposición ni corte

#### Scenario: Anchos amplios
- **WHEN** el listado se muestra a 1024px o en desktop, con sidebar abierto o cerrado
- **THEN** filtros y acciones MUST conservar una disposición legible y coherente con el espacio disponible

#### Scenario: Navegación accesible de controles
- **WHEN** una persona navega la toolbar y paginación mediante teclado o tecnología asistiva
- **THEN** los controles MUST conservar nombres accesibles, orden de foco lógico y activación por teclado

#### Scenario: Editar condiciones avanzadas en pantallas estrechas
- **WHEN** se abre el panel con filtros avanzados a 320 px o 390 px
- **THEN** cada condición SHALL reacomodar el campo, el operador, el valor y sus acciones sin desplazamiento horizontal. Las condiciones SHALL admitir desplazamiento vertical cuando lo requiera el espacio y conservar visibles las acciones de añadir y quitar filtros.

#### Scenario: Combinar y editar filtros avanzados por teclado
- **WHEN** se navega por las condiciones con el teclado
- **THEN** las acciones de quitar y reordenar SHALL anunciar su propósito y las opciones «Y» y «O» SHALL conservar el significado y los valores guardados de la combinación de filtros.

#### Scenario: Reordenar condiciones o prioridades por teclado
- **WHEN** se toma una condición de Filtros o una prioridad de Ordenar con el teclado, se mueve con las flechas y se suelta
- **THEN** el panel SHALL guardar el nuevo orden y reflejarlo en la URL.

### Requirement: Semántica de permisos y exportación preservada en layout responsive
El cambio de presentación MUST conservar permisos de acciones, filtros aplicados y el alcance explícito de exportación existente.

#### Scenario: Acción restringida por permiso
- **WHEN** una persona sin permiso de creación visualiza una tabla responsive
- **THEN** la acción de creación MUST continuar oculta y las acciones restantes conservar su comportamiento

#### Scenario: Exportación desde toolbar reacomodada
- **WHEN** una persona con acceso usa exportación en cualquiera de los anchos soportados
- **THEN** las opciones de exportación MUST conservar sus modalidades, alcance y autorización actuales

### Requirement: Tamaño consistente de controles de tabla
Los controles de tabla MUST conservar sus tamaños compactos existentes independientemente del ancho de pantalla, sin impedir que el layout se adapte.

#### Scenario: Controles en pantallas estrechas
- **WHEN** los controles de tabla se muestran en una pantalla estrecha
- **THEN** los botones y controles conservan sus tamaños compactos y el layout se adapta sin cambiar esos tamaños

#### Scenario: Controles en pantallas amplias
- **WHEN** los controles de tabla se muestran en una pantalla amplia
- **THEN** conservan los mismos tamaños compactos y el layout responsive vigente

### Requirement: Controles activos de filtro uniformes
Los controles de campo, operador, valor, quitar filtro, reinicio y trigger SHALL mantener el alto estándar de 28 px y mostrar su contenido sin clipping ni pérdida de funcionalidad.

#### Scenario: Filtro activo
- **WHEN** se muestra un filtro activo en una tabla
- **THEN** cada control de su grupo y el trigger usan el alto estándar de 28 px, el contenido es visible y las acciones existentes siguen disponibles.

### Requirement: Botón de quitar filtro accesible

El botón X que retira un filtro SHALL exponer un nombre accesible específico para esa acción. En selección, rango y fecha básicos, el botón SHALL ser independiente del botón que abre sus opciones.

#### Scenario: Retirar filtro
- **WHEN** una tecnología de asistencia enfoca el botón X de un filtro
- **THEN** el botón anuncia que retira ese filtro y conserva la acción de quitarlo.

#### Scenario: Limpiar un filtro básico con teclado
- **WHEN** una persona activa con Enter o Espacio el botón que limpia un filtro básico de selección, rango o fecha
- **THEN** el sistema SHALL limpiar únicamente ese filtro, conservar los demás filtros y devolver el foco al activador de su panel cerrado.

#### Scenario: Rango numérico extenso en pantalla estrecha
- **WHEN** la vista previa de un rango numérico requiere más espacio que el disponible en la barra de filtros
- **THEN** el nombre y el botón de limpieza SHALL permanecer visibles, y el panel SHALL presentar ambos límites completos.

### Requirement: Paginación válida y recuperable
Los listados con paginación por número MUST interpretar página y tamaño como enteros positivos seguros con las mismas reglas en servidor e interfaz. MUST limitar la vista a 100 filas por página, mantener el límite propio de exportación y conservar los filtros al regresar de una página fuera de rango.

#### Scenario: Parámetros inválidos o tamaño grande
- **WHEN** se abre un listado con página o tamaño inválido, o se solicita más de 100 filas paginadas
- **THEN** el listado MUST usar valores predeterminados para los inválidos y limitar el tamaño válido a 100 filas

#### Scenario: Cambio de filtros u orden
- **WHEN** se cambian filtros, operador lógico u orden desde una página posterior
- **THEN** el listado MUST cargar desde la primera página con las nuevas condiciones

#### Scenario: Navegación a un enlace filtrado
- **WHEN** se vuelve a una URL con filtros sencillos distintos
- **THEN** los controles MUST reflejar los filtros que usa el listado

#### Scenario: Página fuera de rango con coincidencias
- **WHEN** la página solicitada está después de la última página de resultados
- **THEN** el listado MUST mostrar la situación y ofrecer acceso directo a la última página disponible

#### Scenario: Empates al recorrer páginas
- **WHEN** los registros permanecen iguales y varios comparten los valores de los campos de ordenación
- **THEN** el listado MUST usar un desempate estable para que cada coincidencia aparezca una vez al recorrer las páginas

#### Scenario: Restaurar orden de una columna con identificador derivado

- **WHEN** se abre un enlace cuyo orden válido usa una columna identificada mediante su definición de acceso
- **THEN** la cabecera y el menú SHALL mostrar la dirección activa. La tabla y su CSV MUST conservar el mismo orden solicitado.

#### Scenario: Escritura concurrente durante la consulta de una página

- **WHEN** otra operación modifica datos mientras el sistema obtiene las filas de una página, los datos asociados y su total
- **THEN** una respuesta SHALL representar una sola vista consistente dentro de la empresa activa. Una consulta posterior SHALL poder reflejar los cambios ya confirmados.

### Requirement: Intervalos de fecha relativos a hoy

Los filtros avanzados de fecha MUST permitir aplicar un intervalo con una cantidad entera y una unidad. El período MUST comenzar en el día actual de `America/Lima` desplazado por esa cantidad de períodos, y abarcar un día, siete días o treinta días según la unidad. La tabla y el CSV MUST aplicar los mismos límites de fecha, incluido el inicio y excluido el fin.

#### Scenario: Aplicar un intervalo relativo

- **WHEN** una persona aplica un desplazamiento entero con una unidad válida desde cualquiera de los dos menús avanzados
- **THEN** el sistema muestra el intervalo configurado y filtra tanto el listado como el CSV para ese período de la empresa activa

#### Scenario: Lote con fecha UTC registrada

- **WHEN** un intervalo relativo se aplica al vencimiento o fabricación de un lote
- **THEN** el sistema compara los días UTC registrados con las fechas del intervalo

#### Scenario: Valor incompatible

- **WHEN** la URL contiene una expresión relativa inválida o la persona cambia entre un operador relativo y uno absoluto
- **THEN** la expresión inválida no devuelve filas y el cambio de operador limpia el valor anterior para que la persona pueda completar el nuevo filtro

### Requirement: Límites de fecha de las tablas operativas

Los filtros de fecha de las tablas operativas MUST interpretar el día seleccionado independientemente de la zona del navegador. Para instantes MUST incluir el comienzo del día civil de Lima y usar un límite superior exclusivo al comienzo del día siguiente. Para días registrados MUST usar los límites UTC. Los filtros básicos, los avanzados y sus CSV MUST consultar las mismas fechas.

#### Scenario: Filtrar y exportar un día

- **WHEN** una persona selecciona un día en una tabla de operaciones y exporta los resultados filtrados
- **THEN** la tabla y el CSV incluyen los registros del día mostrado y excluyen los registros que caen en el día siguiente

#### Scenario: Valor de fecha vacío

- **WHEN** se filtra una columna de fecha por vacío o por no vacío
- **THEN** el sistema compara su nulidad sin convertir una cadena vacía a fecha

### Requirement: Estado independiente de las tablas de la ficha de producto

Las tablas de proveedores, opciones y variantes SHALL guardar de forma independiente su página, tamaño, orden, filtros y modo de filtrado. La ficha SHALL restaurar ese estado desde la URL. La exportación SHALL aplicar el estado de la tabla elegida y conservar el alcance del producto y de la empresa.

#### Scenario: Cambiar una tabla de la ficha

- **WHEN** una persona cambia la página, el orden, un filtro o el modo de una tabla
- **THEN** las otras tablas conservan sus controles y resultados

#### Scenario: Buscar y exportar proveedores

- **WHEN** se busca por el nombre de un proveedor y se exportan los resultados
- **THEN** la tabla y el CSV contienen las coincidencias del producto autorizado de la empresa, según el alcance elegido

#### Scenario: Abrir un enlace anterior

- **WHEN** se abre una ficha con parámetros anteriores compartidos
- **THEN** el sistema conserva los parámetros compatibles en las tablas correspondientes y respeta los parámetros específicos ya presentes

### Requirement: Pie de tabla según resultados y selección visible

Las tablas SHALL mostrar un aviso accesible cuando la consulta devuelve cero resultados. Con un total confirmado de cero, SHALL omitir el pie de paginación y conservar los filtros y acciones disponibles. El contador SHALL mostrarse cuando hay filas seleccionadas en la página visible. Las casillas SHALL nombrar en español la selección de una fila o de todas las filas de la página actual.

#### Scenario: Filtro sin coincidencias

- **WHEN** una tabla devuelve un total de cero después de aplicar un filtro
- **THEN** el aviso permanece visible, los filtros pueden ajustarse y el pie de paginación se vuelve a mostrar cuando hay coincidencias
- **AND** la selección de toda la página permanece deshabilitada mientras no haya filas visibles

#### Scenario: Seleccionar y deseleccionar filas

- **WHEN** se seleccionan filas de una página disponible y luego se borra la selección
- **THEN** el contador informa la selección visible y desaparece al quedar vacía
- **AND** la casilla del encabezado anuncia que su alcance corresponde a esta página

#### Scenario: Página solicitada fuera de rango con resultados

- **WHEN** permanecen resultados después de una eliminación, pero la página solicitada deja de existir
- **THEN** se ofrece acceso directo a la última página disponible sin quitar los filtros

#### Scenario: Reconocer visualmente la fila seleccionada

- **WHEN** la persona marca una casilla de selección de una fila visible
- **THEN** la fila SHALL mostrar el resaltado compartido de selección mientras su casilla siga marcada

### Requirement: Modo de filtros del listado de stock

El listado de stock MUST usar solo el grupo de filtros del modo activo para consultar las filas, calcular el total y exportar todos los resultados. El alcance por empresa y por posición exacta de stock MUST aplicarse en todos los modos.

#### Scenario: Cambiar de modo con filtros incompatibles
- **WHEN** el usuario cambia de modo con filtros básicos y reglas avanzadas definidos en la URL
- **THEN** la tabla, la paginación y el CSV completo MUST aplicar los filtros del modo visible y recuperar los valores correspondientes al volver a cada modo

#### Scenario: Filtrar un enlace a una posición de stock
- **WHEN** la URL identifica una posición exacta y se aplica un filtro en cualquier modo
- **THEN** el listado y la exportación MUST devolver esa posición únicamente si pertenece a la empresa activa y cumple el filtro del modo activo

### Requirement: Filtro explícito de actividad en listados administrativos

Los listados de productos, variantes, categorías, unidades de medida, etiquetas, proveedores y miembros, y sus exportaciones CSV, SHALL incluir activos e inactivos cuando Estado esté vacío. Los resultados SHALL respetar la empresa y los permisos de lectura correspondientes.

#### Scenario: Abrir o limpiar el listado
- **WHEN** una persona autorizada abre el listado sin un filtro de Estado o limpia el filtro
- **THEN** la tabla, el total y la exportación SHALL incluir ambos estados entre los registros que cumplen los otros filtros

#### Scenario: Elegir un estado
- **WHEN** una persona elige Activo o Inactivo en el filtro básico
- **THEN** el filtro visible y la URL SHALL representar un solo estado, y el listado y la exportación SHALL incluir únicamente coincidencias de ese estado

### Requirement: Desplazamiento accesible de tablas anchas

Los listados y reportes con columnas fuera de vista MUST contener el desplazamiento horizontal dentro de la tabla. La región SHALL mostrar una indicación de desplazamiento, tener un nombre accesible y recibir foco visible al navegar con Tab.

#### Scenario: Recorrer columnas con teclado

- **WHEN** una persona enfoca una región de tabla que desborda
- **THEN** SHALL poder recorrer las columnas con las flechas izquierda y derecha. Tab SHALL seguir pasando a los controles de la tabla.

#### Scenario: Todas las columnas caben

- **WHEN** el contenido cabe en el ancho disponible, incluso después de redimensionar la ventana u ocultar columnas
- **THEN** el contenedor MUST omitir el aviso y la parada de foco de desplazamiento.

#### Scenario: Contenido de reportes y listados en móvil

- **WHEN** una tabla desborda en una pantalla estrecha
- **THEN** las columnas SHALL seguir siendo alcanzables dentro del contenedor y la página MUST ajustarse al ancho disponible.

### Requirement: Orden por nombres relacionados

Productos SHALL ordenar Categoría y Unidad por sus nombres. Movimientos SHALL ordenar Origen y Destino por nombre de almacén. Movimientos y Almacenes SHALL ordenar Responsable por el nombre y apellido que muestran. Los listados y sus CSV MUST conservar el orden solicitado y un desempate estable por fila.

#### Scenario: Identificadores y nombres en distinto orden

- **WHEN** se solicita ordenar una columna relacionada cuyos identificadores no siguen el orden de los nombres
- **THEN** las páginas y el CSV completo SHALL seguir los nombres, en el sentido elegido, dentro de la empresa activa.

#### Scenario: Coincide el nombre de pila

- **WHEN** dos responsables tienen el mismo nombre de pila
- **THEN** el orden por Responsable SHALL distinguir sus apellidos tal como se muestran.

### Requirement: Preparación y entrega del CSV de una tabla

El menú de exportación y la barra de selección SHALL indicar la preparación en el control que inició la descarga y aceptar una sola solicitud pendiente por tabla. Antes de entregar un CSV, la aplicación MUST comprobar que siguen vigentes el usuario, la empresa y el rol con los que se abrió la tabla.

#### Scenario: Preparar y reintentar una exportación completa

- **WHEN** una persona exporta todos los resultados
- **THEN** el control SHALL indicar la espera, conservar el foco y evitar solicitudes repetidas desde la misma tabla. Si falla, SHALL permitir reintentar.

#### Scenario: Preparar el CSV de la página o la selección

- **WHEN** se solicita la página o la selección visible
- **THEN** el control SHALL indicar la espera, conservar el foco y permitir reintentar si falla. Si la sesión sigue vigente, el CSV SHALL contener las filas del alcance elegido al iniciar, incluso si cambió la página o la selección.

#### Scenario: La sesión cambia mientras se prepara el archivo

- **WHEN** el usuario, la empresa o el rol cambian tras abrir la tabla y antes de entregar un CSV
- **THEN** la interfaz MUST omitir la descarga e informar del cambio. La persona podrá continuar mediante el aviso de sesión.

#### Scenario: Cambiar lo que muestra la tabla antes de exportar

- **WHEN** se encola un filtro o se solicita un cambio de modo, página u orden
- **THEN** la tabla SHALL indicar la actualización y pausar nuevas exportaciones en el menú y la barra de selección hasta mostrar los resultados de la consulta. Las demás tablas de la ficha SHALL conservar sus acciones según su propia consulta.

#### Scenario: Abandonar la tabla antes de recibir el CSV

- **WHEN** la persona sale de la tabla que inició la exportación antes de que el navegador reciba el archivo
- **THEN** la interfaz SHALL omitir la descarga y los avisos de la operación anterior.

### Requirement: Acciones de selección de tabla

La tabla SHALL mostrar una barra adaptable para las filas seleccionadas visibles. La barra SHALL permitir limpiar la selección completa y exportar las filas visibles seleccionadas. Si el rol permite eliminar en lote, el listado SHALL presentar una sola acción de eliminación para esa selección.

#### Scenario: Selección en pantalla estrecha

- **WHEN** una persona selecciona una fila en un listado de 320 px de ancho
- **THEN** cada control de selección SHALL caber en el ancho disponible y la navegación de páginas SHALL seguir siendo operable

#### Scenario: Limpiar con varias páginas seleccionadas

- **WHEN** una persona marca filas en dos páginas y activa «Limpiar selección» o pulsa Escape con la barra activa
- **THEN** todas las filas SHALL quedar desmarcadas, incluidas las de la otra página

#### Scenario: Exportar o recibir un rechazo de eliminación

- **WHEN** una persona exporta la selección o recibe un error al intentar eliminarla
- **THEN** las casillas seleccionadas SHALL conservar su estado y la operación SHALL usar únicamente las filas seleccionadas visibles

#### Scenario: Esperar el resultado de la eliminación

- **WHEN** una persona confirma una eliminación con teclado
- **THEN** la acción SHALL conservar el foco e indicar la espera. Las pulsaciones repetidas SHALL dejar una sola solicitud en curso. Escape SHALL conservar la selección y el diálogo durante la espera

#### Scenario: Revisar un rechazo de eliminación

- **WHEN** el servidor rechaza una eliminación confirmada
- **THEN** el diálogo SHALL enfocar el aviso o la acción para actualizar la lista cuando corresponda. Si la persona cierra el diálogo con Escape, el listado SHALL conservar las marcas

### Requirement: Recuperación de filtros por identificador guardados en enlaces

Un criterio de listado por referencia SHALL validar el formato de sus identificadores antes de ejecutar la comparación en PostgreSQL. Un criterio con uno o más identificadores malformados SHALL producir cero coincidencias para ese criterio, con la misma semántica en el listado y la exportación completa. Los demás criterios SHALL conservar el operador lógico elegido y el alcance de empresa.

#### Scenario: Abrir un enlace con una selección inválida

- **WHEN** un enlace contiene un filtro por referencia con un identificador malformado en un selector sencillo o avanzado
- **THEN** el listado SHALL cargar, conservar el criterio activo y permitir retirarlo desde el control de filtro visible
- **AND** el criterio inválido SHALL producir cero coincidencias incluso con un operador de exclusión

#### Scenario: Selección activa ausente de las opciones

- **WHEN** una selección activa deja de figurar entre las opciones del filtro
- **THEN** el control SHALL indicar que hay una selección no disponible sin mostrar el identificador como etiqueta
- **AND** el selector SHALL ofrecer quitar las opciones no disponibles conservando las disponibles, el operador y los demás criterios. Al activar la acción con el teclado, el foco SHALL volver al selector.

#### Scenario: Filtrar referencias vacías

- **WHEN** se aplica «Está vacío» o «No está vacío» a una columna de referencias
- **THEN** el listado SHALL comparar la presencia de la referencia sin convertir una cadena vacía a UUID

#### Scenario: Exportar después de abrir un enlace filtrado

- **WHEN** se solicita la exportación completa con un criterio por referencia malformado
- **THEN** el CSV SHALL aplicar la misma condición que el listado y los mismos límites de empresa y permisos

### Requirement: Referencias ligeras en los filtros de inventario

Los selectores de Control de stock, Lotes y Kardex SHALL recibir el identificador, nombre y SKU de los productos de la empresa activa. Las opciones de almacén de esas tablas y Movimientos SHALL recibir identificador y nombre. Las opciones SHALL ordenarse por nombre con desempate estable y los filtros SHALL aplicarse por identificador.

#### Scenario: Abrir un listado con un catálogo grande

- **WHEN** la persona abre un listado de inventario
- **THEN** el conjunto de opciones SHALL omitir el resto de los campos de producto y almacén. Los datos de las filas visibles SHALL seguir disponibles según el listado.

#### Scenario: Elegibilidad de los filtros

- **WHEN** la empresa tiene productos o almacenes inactivos
- **THEN** el selector de productos SHALL mostrar los activos. El selector de almacenes SHALL conservar los inactivos disponibles para la consulta histórica.

#### Scenario: Buscar y seleccionar una referencia por nombre o SKU

- **WHEN** la persona escribe el nombre de una referencia o el SKU de un producto en un filtro básico o avanzado
- **THEN** el selector SHALL mostrar las opciones coincidentes y el listado y el CSV SHALL aplicar los identificadores elegidos.

### Requirement: Anuncio del orden aplicado a una tabla

Las tablas con ordenación SHALL comunicar sus criterios activos, la dirección y la prioridad a tecnologías de asistencia. La cabecera visible del criterio principal SHALL identificar su dirección de orden.

#### Scenario: Orden recuperado o modificado

- **WHEN** una persona abre un listado ordenado o cambia una dirección en el menú
- **THEN** la cabecera y la descripción de la tabla SHALL reflejar la dirección vigente. El menú SHALL identificar cada dirección con su nombre completo.

#### Scenario: Ordenación múltiple con una columna oculta

- **WHEN** se ordena por varios criterios y se oculta la columna principal
- **THEN** la descripción SHALL conservar los criterios y sus prioridades. Ninguna cabecera visible SHALL identificar un criterio secundario como principal.

### Requirement: Búsqueda por nombre visible de los campos de tabla

Los selectores de campos de filtros avanzados y de orden SHALL encontrar coincidencias con el nombre que muestran en pantalla.

#### Scenario: Buscar un campo cuyo identificador difiere del nombre visible

- **WHEN** una persona escribe el nombre visible de un campo y elige el resultado
- **THEN** el selector SHALL aplicar el filtro o el orden al identificador del campo elegido.

### Requirement: Aislamiento de filtros guardados entre modos

En una tabla con filtrado básico y avanzado, el listado, el conteo y el CSV completo MUST construir condiciones solo para el modo activo. Las reglas guardadas del otro modo SHALL permanecer disponibles al volver a ese modo.

#### Scenario: Abrir en modo básico un enlace con una regla avanzada obsoleta

- **WHEN** el enlace contiene una regla avanzada que se refiere a un campo antiguo o a un valor incompatible y está activo el modo básico
- **THEN** el listado y el CSV SHALL aplicar los filtros básicos dentro del alcance autorizado.

#### Scenario: Activar una regla avanzada incompatible

- **WHEN** el modo avanzado o por comandos está activo y se usa una regla incompatible
- **THEN** el servicio MUST aplicar las validaciones habituales de las reglas avanzadas.

### Requirement: Identificación de responsables en filtros de inventario

El filtro de responsable en Almacenes y Movimientos SHALL mostrar el nombre completo y el correo de cada persona autorizada para aparecer como opción. El selector SHALL buscar por esos datos visibles y aplicar el filtro por identificador en la empresa activa.

#### Scenario: Dos responsables comparten el nombre

- **WHEN** una persona abre el filtro con dos responsables homónimos
- **THEN** el selector SHALL presentar sus opciones por separado y permitir distinguirlas y recorrerlas por teclado
- **AND** al elegir uno, el listado SHALL usar su identificador y conservar los demás criterios activos

### Requirement: Foco al alcanzar un límite de paginación

El paginador compartido SHALL conservar el foco del botón activado al llegar a la primera o la última página, exponer que ese botón queda inactivo y anunciar la página visible.

#### Scenario: Activar un botón que alcanza un límite

- **WHEN** una persona navega con el teclado hasta la primera o la última página
- **THEN** el botón usado SHALL conservar el foco y MUST impedir otra navegación en esa dirección
- **AND** los botones inactivos SHALL quedar fuera del orden habitual de tabulación
