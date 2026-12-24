# Experiencia global Specification

## Purpose

Proveer una experiencia comprensible, accesible y consistente en las superficies públicas y operativas de Inventra, sin debilitar seguridad ni ocultar los estados reales del sistema.

## Requirements

### Requirement: Interacción accesible y adaptable

Las páginas MUST admitir navegación por teclado, exponer su estado a tecnologías de asistencia y adaptarse sin desbordamiento horizontal. Las toolbars MUST mantener el tamaño de sus botones y alinear «Opciones de vista» con las demás acciones en espacios estrechos y a la derecha en espacios amplios. El layout protegido MUST evitar scroll vacío por altura mínima y márgenes, y conservar el scroll del contenido y el sidebar en móvil y escritorio.

#### Scenario: Opciones de vista en toolbar estrecha
- **WHEN** una toolbar compartida se adapta a un contenedor estrecho
- **THEN** «Opciones de vista» queda alineada a la izquierda junto a las demás acciones y sus botones mantienen su tamaño estándar

#### Scenario: Navegación por teclado
- **WHEN** una persona recorre una página usando solo teclado
- **THEN** el foco visible sigue el orden de lectura y no cae en controles ocultos o colapsados

#### Scenario: Vista móvil
- **WHEN** una persona abre una página operativa en una pantalla estrecha
- **THEN** el contenido y las acciones principales siguen disponibles sin desbordamiento horizontal

#### Scenario: Opciones de vista en toolbar amplia
- **WHEN** una toolbar compartida dispone de espacio para su disposición amplia
- **THEN** «Opciones de vista» permanece alineada a la derecha y sus botones mantienen su tamaño estándar

#### Scenario: Dashboard sin contenido alto
- **WHEN** el contenido del área protegida no supera la altura visible disponible en móvil o escritorio
- **THEN** el layout no introduce desplazamiento vertical vacío por la altura mínima combinada con márgenes del inset

#### Scenario: Dashboard con contenido largo
- **WHEN** el contenido del área protegida supera la altura visible disponible
- **THEN** se conserva el desplazamiento vertical real y el funcionamiento del sidebar

### Requirement: Grupos del sidebar expanden sin navegar
Cada elemento del sidebar que contiene subopciones SHALL alternar su expansión sin cambiar la ruta actual, y como máximo un grupo SHALL permanecer expandido. Las opciones hijas SHALL conservar navegación directa a su destino.

#### Scenario: Abrir o cerrar un grupo
- **WHEN** la persona activa el nombre de un grupo del sidebar con subopciones
- **THEN** el grupo alterna su estado expandido y la ruta actual permanece igual

#### Scenario: Navegar a una opción hija
- **WHEN** la persona activa una opción hija visible del grupo
- **THEN** la aplicación navega a la ruta de esa opción

#### Scenario: Un solo grupo expandido
- **WHEN** la persona expande un grupo mientras otro grupo está abierto
- **THEN** el grupo anterior se contrae y solo el nuevo grupo permanece expandido

#### Scenario: Usar el control con teclado
- **WHEN** la persona enfoca un grupo y lo activa con teclado
- **THEN** el grupo alterna y expone su estado expandido o contraído a tecnologías de asistencia

### Requirement: Estados de contenido y formularios
Las páginas MUST comunicar estados de carga, error, vacío y éxito pertinentes a la tarea, y MUST permitir corregir errores de formulario sin perder datos ingresados cuando la solicitud no se completa.

#### Scenario: Lista vacía o en carga
- **WHEN** una lista todavía carga o no contiene registros
- **THEN** la página comunica el estado y ofrece la acción siguiente pertinente cuando exista

#### Scenario: Error de validación
- **WHEN** un formulario recibe datos inválidos o la operación falla
- **THEN** el error se comunica junto al control afectado o en un estado anunciado y los datos ingresados se conservan para reintento

### Requirement: Contenido comercial verificable
La página pública MUST presentar como hechos únicamente métricas, testimonios y garantías que tengan evidencia aprobada, y MUST describir con claridad los destinos externos de sus acciones principales.

#### Scenario: Prueba comercial sin respaldo
- **WHEN** una métrica, testimonio o garantía no tiene evidencia aprobada
- **THEN** no se presenta como hecho ni como experiencia real de clientes

#### Scenario: Acción que sale del sitio
- **WHEN** un CTA abre un canal externo
- **THEN** su etiqueta o contexto informa el destino antes de activar la acción

### Requirement: Seguridad y comportamiento de dominio conservados
Las mejoras visuales MUST conservar las autorizaciones, separación por tenant, registro público cerrado, protecciones de sesión y reglas de existencias/lotes/kardex.

#### Scenario: Prueba de rutas protegidas
- **WHEN** una persona de prueba no tiene sesión o intenta acceder a datos de otro tenant
- **THEN** el sistema conserva las respuestas de autorización existentes y no revela datos de otra empresa

#### Scenario: Registro público
- **WHEN** una persona no autenticada intenta crear una cuenta desde la web pública
- **THEN** el registro continúa cerrado

#### Scenario: Selección de empresa sin sesión
- **WHEN** una persona sin una sesión válida abre la selección de empresa
- **THEN** se redirige al inicio de sesión sin intentar cargar membresías en segundo plano

### Requirement: Orientación visual del área operativa
El dashboard y su navegación compartida MUST presentar una jerarquía visual coherente con la identidad de Inventra y permitir identificar la ubicación y las acciones disponibles sin ocultar los datos reales del tenant.

#### Scenario: Resumen operativo adaptable
- **WHEN** una persona autorizada consulta el dashboard en móvil o escritorio
- **THEN** identifica las métricas y alertas disponibles y puede acceder a sus acciones sin desbordamiento horizontal

#### Scenario: Navegación según rol
- **WHEN** una persona navega por el área protegida
- **THEN** identifica la sección actual y solo se presentan las opciones permitidas por su rol según las reglas existentes

#### Scenario: Información de la empresa activa
- **WHEN** una persona cambia de empresa y consulta el dashboard
- **THEN** el resumen conserva los datos y métricas autorizados de la empresa activa, sin revelar datos de otra empresa

### Requirement: Lectura de tablas sin resultados
Las tablas paginadas MUST comunicar la ausencia de resultados de manera visible y coherente con el total de páginas, también en pantallas estrechas.

#### Scenario: Tabla ancha sin resultados en móvil
- **WHEN** una tabla sin resultados es más ancha que el área visible de una pantalla estrecha
- **THEN** el mensaje de ausencia de resultados es visible sin desplazamiento horizontal

#### Scenario: Paginación vacía
- **WHEN** una tabla no tiene páginas de resultados
- **THEN** la interfaz comunica la ausencia de páginas sin mostrar una página actual mayor que el total y no ofrece navegación a páginas inexistentes

### Requirement: Acciones visibles según permisos efectivos
Las vistas protegidas MUST mostrar affordances de escritura solo cuando el rol vigente tenga el permiso correspondiente; la autorización del servidor sigue siendo obligatoria.

#### Scenario: Rol de solo lectura
- **WHEN** una persona con permiso de lectura pero sin permisos de escritura consulta stock o lotes
- **THEN** puede consultar y exportar datos permitidos, pero no se le presentan controles de ajuste, transferencia, creación, edición o eliminación sin autorización

#### Scenario: Rol con permisos parciales
- **WHEN** una persona tiene solo algunos permisos de escritura de la vista
- **THEN** se muestran únicamente las acciones correspondientes a esos permisos

#### Scenario: Viewer consulta listados de productos
- **WHEN** una persona con rol viewer, sin permisos efectivos para crear o eliminar productos, consulta el listado
- **THEN** no se presentan las acciones «Nuevo producto» ni eliminación; sí permanecen disponibles las acciones de lectura y exportación permitidas

#### Scenario: Administrador consulta listados de productos
- **WHEN** una persona administradora con permisos efectivos de creación y eliminación consulta el listado
- **THEN** se presentan las acciones de escritura autorizadas

#### Scenario: Acciones en pantalla estrecha
- **WHEN** una persona autorizada o viewer consulta los listados en una pantalla estrecha
- **THEN** las acciones visibles respetan los mismos permisos y el toolbar conserva su comportamiento responsive sin desbordamiento causado por controles ocultos

### Requirement: Navegación inicial de la portada
La portada MUST mostrar la marca y ofrecer acceso a la navegación principal y al inicio de sesión desde el primer estado visible, sin requerir desplazamiento.

#### Scenario: Apertura de portada
- **WHEN** una persona abre la portada en móvil o escritorio
- **THEN** puede identificar Inventra y acceder a la navegación y al inicio de sesión sin desplazarse

### Requirement: Presentación honesta del producto
La portada MUST explicar el funcionamiento de Inventra mediante contenido fiel a sus capacidades reales y distinguir los datos de ejemplo de datos reales. Los roles, estados y reglas que mencione SHALL coincidir con los de la aplicación.

#### Scenario: Demostración ilustrativa
- **WHEN** la portada presenta datos ilustrativos de inventario
- **THEN** los identifica como ejemplo y no los presenta como datos reales de clientes

#### Scenario: Demo no disponible
- **WHEN** no existe un acceso de demostración habilitado
- **THEN** la portada no ofrece una acción que prometa acceder a una demo disponible

#### Scenario: Demo disponible
- **WHEN** el acceso de demostración está habilitado
- **THEN** la portada lo presenta como acción principal junto al inicio de sesión

### Requirement: Contenido sin movimiento obligatorio
La portada MUST presentar el contenido esencial sin depender de animaciones y respetar la preferencia de movimiento reducido.

#### Scenario: Movimiento reducido
- **WHEN** la persona activa la preferencia de movimiento reducido
- **THEN** puede leer y utilizar la portada sin movimiento decorativo continuo

### Requirement: Páginas públicas sin desbordamiento horizontal
Las páginas públicas de portada y legales MUST evitar el desbordamiento horizontal y mantener sus enlaces dentro del viewport en tamaños móviles.

#### Scenario: Pantalla móvil estrecha
- **WHEN** una persona visita `/`, `/terminos` o `/privacidad` en un viewport de 320px o 390px
- **THEN** el ancho de documento no supera el ancho visible y los enlaces permanecen visibles y utilizables.

#### Scenario: Viewport mediano o de escritorio
- **WHEN** una persona visita esas rutas a 768px o en desktop
- **THEN** el contenido conserva el layout existente sin desbordamiento horizontal.

### Requirement: Consulta de sesión a demanda en navegador

La interfaz MUST consultar `/api/v1/auth/me` desde el navegador solo en los flujos que consumen la sesión cliente. Esto MUST NOT sustituir ninguna verificación de sesión en servidor.

#### Scenario: Abrir la portada o el inicio de sesión

- **WHEN** un visitante abre una página pública que no necesita la sesión en el navegador
- **THEN** la página carga sin pedir `/api/v1/auth/me`

#### Scenario: Aceptar invitación

- **WHEN** se carga la aceptación de una invitación
- **THEN** el flujo conserva su consulta de sesión cliente para decidir si debe pedir acceso o creación de cuenta

### Requirement: Configuración de acuerdo con el permiso efectivo

La navegación de Configuración MUST mostrar cada opción que el rol puede abrir. La página de Empresa MUST ofrecer edición solo con permiso administrativo de empresa.

#### Scenario: Consultar la empresa sin permiso de edición

- **WHEN** una persona con permiso de lectura abre Empresa desde Configuración
- **THEN** ve los datos de la empresa activa sin controles de edición o guardado

#### Scenario: Abrir notificaciones con rol Empleado

- **WHEN** una persona con rol Empleado abre Configuración
- **THEN** puede acceder a Notificaciones desde el menú y no se incluyen destinos para los que carece de permiso

#### Scenario: Consultar destinos de grupo

- **WHEN** una opción comparte URL con un grupo del menú
- **THEN** la ruta visible y la comprobación de permiso identifican la opción específica

### Requirement: Fechas operativas estables

El sistema SHALL mostrar los instantes de las vistas operativas en `America/Lima`, salvo las vistas con una zona explícita en su especificación. Los calendarios SHALL usar las etiquetas en español y presentar el día seleccionado de forma estable.

#### Scenario: Servidor y navegador en zonas distintas

- **WHEN** se abre una tabla con instantes cercanos a medianoche desde una zona distinta a la del servidor
- **THEN** la tabla muestra el mismo día y hora de Lima antes y después de la hidratación

### Requirement: Permisos de consulta y acciones en la ficha de producto

La ficha SHALL exigir permiso de lectura del producto y cargar cada sección relacionada solo con el permiso de lectura correspondiente. Los controles, hojas y acciones colectivas de escritura SHALL requerir el mismo permiso efectivo que su operación de servidor. La selección y la exportación SHALL estar disponibles para las filas autorizadas.

#### Scenario: Persona con acceso de solo lectura al catálogo

- **WHEN** una persona con permisos de lectura del catálogo abre una ficha, navega sus tablas o selecciona filas
- **THEN** puede consultar, filtrar y exportar los datos autorizados sin que aparezcan controles de escritura que su rol no permite

#### Scenario: Selección en una pantalla estrecha

- **WHEN** una persona selecciona filas visibles de una tabla de la ficha en móvil
- **THEN** puede acceder a la exportación y limpiar la selección mediante controles que caben en el área visible

#### Scenario: Ficha con permisos parciales

- **WHEN** una persona puede leer el producto y solo una parte de sus recursos relacionados
- **THEN** la ficha conserva los datos del producto y muestra únicamente las secciones y acciones autorizadas

#### Scenario: Persona autorizada para escribir en catálogo

- **WHEN** la persona tiene permiso para crear, actualizar o eliminar en la ficha
- **THEN** la interfaz muestra las acciones correspondientes y la API continúa comprobando los permisos de cada operación

### Requirement: Avisos transitorios compatibles con las confirmaciones

Fuera de un panel modal, el sistema SHALL presentar los avisos debajo de la cabecera en pantallas estrechas y en la esquina inferior derecha en pantallas amplias. Durante la presentación de un aviso con un panel modal, el sistema SHALL reservar una franja encima del panel para el aviso más reciente. La región anunciada de avisos SHALL tener un nombre en español.

#### Scenario: Abrir una confirmación mientras se muestra un aviso

- **WHEN** la persona abre un formulario o una confirmación mientras sigue visible el aviso de una acción anterior
- **THEN** el aviso aparece encima del panel y los campos y botones permanecen utilizables en móvil y escritorio

#### Scenario: Mostrar un aviso dentro de un panel modal

- **WHEN** una operación muestra un aviso con el panel modal abierto
- **THEN** la región de avisos lo anuncia, el aviso se muestra fuera del panel y el espacio reservado se libera al terminar su presentación

### Requirement: Recuperación de un fallo inesperado al cargar una página

La página SHALL anunciar en español un fallo inesperado y ofrecer una acción para reintentar la carga con la dirección y parámetros actuales. El mensaje SHALL proteger los detalles internos del error.

#### Scenario: Fallo del contenido de una página de trabajo

- **WHEN** falla una consulta del contenido y ya se pudo cargar el espacio de trabajo
- **THEN** la cabecera y la navegación permanecen disponibles, y el contenido comunica el error y muestra un control «Reintentar» accesible por teclado

#### Scenario: Recuperar la carga después de un fallo transitorio

- **WHEN** la causa del fallo se resuelve y la persona activa «Reintentar»
- **THEN** una nueva solicitud recupera la página con los filtros y parámetros que tenía al fallar

#### Scenario: Fallo al cargar la estructura del espacio de trabajo

- **WHEN** el fallo inesperado impide cargar la cabecera y la navegación
- **THEN** la aplicación presenta el mismo mensaje de error y permite reintentar la carga

### Requirement: Generación acotada y recuperable de variantes

La vista previa SHALL cargar al abrir el diálogo las combinaciones pendientes del producto de la empresa activa y comprobar su número antes de construir las filas. La generación colectiva SHALL aceptar de 1 a 100 variantes por solicitud y verificar sus referencias dentro de la empresa y el producto activos como una operación atómica. La consulta y la generación MUST verificar el permiso de crear variantes.

#### Scenario: Demasiadas combinaciones

- **WHEN** hay más de 100 combinaciones pendientes en el producto
- **THEN** la interfaz comunica el límite sin construir las filas y la API rechaza una tanda equivalente sin crear variantes

#### Scenario: Referencias válidas reutilizadas en varias variantes

- **WHEN** una tanda explícita contiene variantes que comparten valores de opción y cada variante tiene como máximo un valor de cada opción del producto
- **THEN** el servidor permite reutilizar esos valores y guarda todas las asociaciones de la tanda junto a las variantes

#### Scenario: Rechazo de referencias o SKU

- **WHEN** una variante tiene una referencia fuera de alcance, selecciona dos valores de una opción o entra en conflicto por SKU
- **THEN** la operación conserva el catálogo previo y, si se inició desde el diálogo, la interfaz muestra el error y conserva los SKU editados para reintentar

#### Scenario: Combinaciones que ya tienen variante

- **WHEN** un producto tiene variantes para parte o todas sus combinaciones, incluso con SKU editados o variantes inactivas
- **THEN** la vista previa SHALL omitir las combinaciones con esos mismos conjuntos de valores, aunque la variante quede fuera de la página o del filtro del listado
- **AND** si todas tienen variante, SHALL indicar que no quedan combinaciones pendientes

#### Scenario: Generaciones simultáneas

- **WHEN** otra sesión guarda una combinación pendiente o cambia las opciones de modo que las combinaciones enviadas ya no son válidas después de cargar la vista previa
- **THEN** el servidor SHALL rechazar la tanda anterior sin guardar ninguna fila. La interfaz SHALL ofrecer actualizar la vista previa y conservar los SKU editados de las combinaciones aún pendientes

#### Scenario: Vista previa no disponible

- **WHEN** falla la consulta de combinaciones pendientes
- **THEN** el diálogo SHALL informar del fallo y ofrecer reintentar la consulta antes de guardar

### Requirement: Nombres de controles compartidos

Los controles predeterminados para cerrar diálogos y hojas, limpiar la selección y anunciar carga, y la ruta de navegación SHALL exponer un nombre accesible en español. Los menús de acciones de fila SHALL identificar el registro cuando el listado dispone de un nombre o referencia.

#### Scenario: Recorrer los controles

- **WHEN** una persona enfoca el cierre de una hoja o la acción que limpia la selección de una tabla
- **THEN** el control SHALL comunicar su acción como «Cerrar» o «Limpiar selección», respectivamente.

#### Scenario: Abrir las acciones de un producto

- **WHEN** una persona enfoca el menú de acciones de un producto
- **THEN** el botón SHALL anunciar las acciones del registro e identificarlo con su nombre y SKU, y «Ver detalles» SHALL abrir la ficha al activarse con teclado.

### Requirement: Contraste del texto de acción en ambos temas

Los enlaces y controles activos con texto morado SHALL tener una relación de contraste de al menos 4,5:1 con su superficie en los temas claro y oscuro, incluso al recibir foco o al pasar el puntero.

#### Scenario: Consultar acciones operativas en modo oscuro

- **WHEN** una persona abre un enlace de compra, un movimiento desde Kardex o un detalle de auditoría
- **THEN** el texto de las acciones SHALL ser legible sobre la superficie activa y permitir distinguir el foco por teclado

#### Scenario: Cambiar el tema de una página con enlaces y botones

- **WHEN** una persona cambia entre los modos claro y oscuro
- **THEN** los enlaces públicos y operativos SHALL conservar su contraste. Los botones primarios SHALL conservar la combinación de fondo y texto propia de su tema.

### Requirement: Edición recuperable de los datos de la empresa

El alta y la edición SHALL recortar los extremos de los datos de texto antes de validarlos y guardar los datos opcionales vacíos como nulos. La edición parcial SHALL conservar los datos omitidos y limitarse a la empresa activa y a su permiso administrativo.

#### Scenario: Borrar datos opcionales

- **WHEN** un administrador borra el RUC o el correo de contacto y guarda el formulario
- **THEN** la empresa activa SHALL guardar esos datos como ausentes y la pantalla SHALL mostrar los valores confirmados

#### Scenario: Datos informados inválidos

- **WHEN** el nombre o país queda vacío al recortarlo o el RUC o correo informado tiene formato inválido
- **THEN** el sistema SHALL rechazar la escritura y permitir corregir los campos del formulario

#### Scenario: La escritura se rechaza

- **WHEN** se intenta guardar un RUC o correo en uso, o falla el guardado
- **THEN** el formulario SHALL anunciar el motivo disponible y conservar los datos editados para corregir o reintentar

### Requirement: Recuperación de un enlace de detalle no disponible

Los detalles de productos, proveedores, movimientos y órdenes de compra SHALL validar su identificador antes de consultar el registro y resolver su disponibilidad dentro de la empresa activa. Las comprobaciones de sesión, permiso y disponibilidad SHALL completarse antes de empezar a enviar el contenido de la ficha. Cuando el registro no esté disponible, el panel SHALL conservar la navegación y ofrecer un regreso directo a su listado.

#### Scenario: Identificador inválido, desconocido o de otra empresa

- **WHEN** una persona autorizada abre directamente una ficha con un identificador mal formado o un registro ausente en la empresa activa
- **THEN** la respuesta SHALL devolver HTTP 404, mostrar el encabezado de recuperación correspondiente y evitar revelar información del registro o de otra empresa

#### Scenario: Regresar a la tarea desde un enlace no disponible

- **WHEN** una persona abre una ficha no disponible en móvil o escritorio y activa el enlace de regreso con teclado o puntero
- **THEN** el panel SHALL abrir el listado del módulo dentro de la empresa activa

#### Scenario: Abrir un enlace sin el acceso requerido

- **WHEN** una persona sin sesión o sin el permiso de lectura abre una ficha con cualquier identificador
- **THEN** el panel SHALL aplicar los flujos existentes de acceso antes de consultar el registro

### Requirement: Hidratación de las rutas protegidas

El panel SHALL conservar el HTML inicial del contenido de la ruta mientras el navegador activa sus controles.

#### Scenario: Carga directa de Stock o Lotes

- **WHEN** una persona autenticada abre directamente o recarga Stock o Lotes
- **THEN** los controles de la página SHALL quedar operativos sin un error de hidratación que descarte el HTML inicial.

### Requirement: Preferencia de navegación de escritorio

El panel SHALL aplicar desde el primer render la última preferencia de expansión vigente de la navegación de escritorio en el navegador.

#### Scenario: Recargar con la navegación contraída

- **WHEN** la persona contrae la navegación en escritorio y recarga una página protegida antes de que venza la preferencia
- **THEN** la navegación SHALL permanecer contraída y el disparador SHALL anunciar ese estado.

#### Scenario: Recargar después de expandir la navegación

- **WHEN** la persona expande la navegación y vuelve a cargar una página protegida
- **THEN** la navegación SHALL aparecer expandida.

#### Scenario: Abrir el panel en móvil

- **WHEN** la persona carga el panel con un ancho de pantalla móvil
- **THEN** la navegación SHALL empezar cerrada y SHALL poder abrirse con el disparador.

### Requirement: Foco visible junto a columnas fijas

Una tabla con desplazamiento horizontal y columnas fijas SHALL mostrar los controles que reciben foco en el espacio libre de la fila. Las celdas fijas SHALL cubrir el contenido que se desplaza debajo.

#### Scenario: Recorrer encabezados con teclado en móvil

- **WHEN** una persona enfoca un control que cabe en la zona libre pero queda cubierto por una columna fija
- **THEN** la tabla SHALL ajustar el desplazamiento horizontal para mostrarlo por completo, conservando el foco y la posición de las columnas fijas.

### Requirement: Metadatos públicos del sitio

El sitio SHALL servir `robots.txt`, `sitemap.xml` y `manifest.webmanifest` sin exigir sesión, y sus metadatos SHALL usar el origen público desplegado. La imagen para redes SHALL medir lo que declara y MUST NOT mostrar datos personales.

#### Scenario: Un buscador consulta los metadatos

- **WHEN** un cliente sin sesión solicita `robots.txt`, `sitemap.xml` o `manifest.webmanifest`
- **THEN** recibe el documento con su tipo de contenido, sin redirección al inicio de sesión

#### Scenario: Compartir la portada

- **WHEN** una red social lee los metadatos de la portada
- **THEN** la URL canónica y la imagen apuntan al origen desplegado y la imagen coincide con las dimensiones declaradas

#### Scenario: Ruta protegida sin sesión

- **WHEN** un cliente sin sesión solicita una ruta del panel
- **THEN** el proxy conserva la redirección al inicio de sesión

#### Scenario: Incrustar Inventra en otro sitio

- **WHEN** otro origen intenta mostrar una página de Inventra dentro de un marco
- **THEN** la respuesta indica al navegador que lo impida

### Requirement: Muestra interactiva de inventario
La portada SHALL ofrecer una muestra ilustrativa en la que registrar una entrada o una salida actualiza a la vez las existencias, el saldo y el kardex de ejemplo. La muestra MUST NOT consultar ni guardar datos.

#### Scenario: Registrar un movimiento de ejemplo
- **WHEN** una persona registra una entrada o una salida con puntero o teclado
- **THEN** el saldo, las cajas y la primera fila del kardex reflejan el mismo resultado y el cambio se anuncia a tecnologías de asistencia

#### Scenario: Saldo por debajo del mínimo
- **WHEN** el saldo de ejemplo es menor que el mínimo
- **THEN** la muestra presenta el aviso de stock bajo con el saldo y el mínimo

#### Scenario: Salida sin existencias suficientes
- **WHEN** la salida de ejemplo supera el saldo
- **THEN** la acción no está disponible y el saldo no llega a ser negativo

#### Scenario: Movimiento reducido
- **WHEN** la persona prefiere movimiento reducido
- **THEN** los cambios de la muestra se aplican sin animación
