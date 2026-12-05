## Purpose

Ofrece una vista resumida y reportes exportables del inventario a partir de datos consistentes, filtrados y aislados por empresa.

## Requirements

### Requirement: Dashboard de inventario

El resumen SHALL mostrar los totales de productos y almacenes, incluidos inactivos, y de alertas activas reconciliadas. SHALL contar productos activos por debajo de su mínimo global. Las métricas SHALL respetar la empresa activa y los permisos. La valoración de control interno SHALL usar costo promedio ponderado por variante y almacén con historial monetario completo y autorizado. Con saldos positivos de costo desconocido o historial incompleto, SHALL indicar valoración incompleta.

#### Scenario: Métrica dentro del tenant
- **WHEN** un usuario autorizado consulta el dashboard de su empresa
- **THEN** el sistema SHALL calcular cada métrica aprobada usando exclusivamente datos de esa empresa

#### Scenario: Métricas acordadas del dashboard
- **WHEN** un usuario autorizado consulta el dashboard de su empresa
- **THEN** el sistema SHALL mostrar los totales de productos y almacenes (incluidos los inactivos), alertas activas reconciliadas y productos activos por debajo de su mínimo global configurado

#### Scenario: Conteos totales incluyen registros inactivos
- **WHEN** el tenant tiene productos o almacenes inactivos
- **THEN** los totales del dashboard SHALL incluir esos productos y almacenes, mientras la métrica de stock bajo SHALL conservar únicamente productos activos

#### Scenario: Mínimo global de stock
- **WHEN** el stock de un producto se compara con el mínimo configurado para ese producto
- **THEN** el sistema SHALL contar un producto activo como stock bajo solo cuando su stock total relevante sea menor que ese mínimo, sin sustituirlo por mínimos específicos de almacén

#### Scenario: Valoración interna completa
- **WHEN** todo stock positivo tiene historial Kardex completo y costo promedio ponderado conocido
- **THEN** el sistema SHALL mostrar el valor actual en céntimos/PEN con alcance explícito de control interno, sin presentarlo como valoración contable o tributaria

#### Scenario: Valoración histórica incompleta
- **WHEN** existe stock positivo sin historial monetario completo o con costo desconocido
- **THEN** el sistema SHALL omitir el total monetario e indicar valoración incompleta, sin inferir ni modificar costos legados

#### Scenario: Usuario sin permiso de alertas
- **WHEN** un usuario consulta el dashboard sin permiso para leer alertas
- **THEN** el sistema SHALL omitir la métrica de alertas y SHALL mantener las demás métricas dentro del tenant activo

#### Scenario: Alertas de otro tenant
- **WHEN** el dashboard del tenant activo se consulta mientras otro tenant tiene alertas activas
- **THEN** el conteo SHALL incluir exclusivamente las alertas activas reconciliadas del tenant activo

### Requirement: Reportes de inventario filtrables

El sistema SHALL ofrecer reportes de stock actual, movimientos, inventario por almacén o categoría y stock bajo. SHALL aplicar los filtros de fecha, almacén y producto pertinentes y aislar los datos por empresa. El reporte de movimientos SHALL interpretar las fechas en UTC, con inicio inclusivo a las 00:00 de la fecha inicial y fin exclusivo a las 00:00 del día siguiente a la fecha final.

#### Scenario: Filtrar reporte

- **WHEN** un usuario autorizado solicita un reporte con fechas, almacén o producto
- **THEN** el sistema SHALL devolver únicamente filas que coincidan con todos los filtros aplicables y pertenezcan a su empresa

#### Scenario: Fechas UTC del reporte de movimientos

- **WHEN** un usuario solicita movimientos para un rango de fechas
- **THEN** el sistema SHALL incluir el instante inicial UTC y el último instante del día final, SHALL excluir el instante previo al inicio y el instante de las 00:00 UTC del día siguiente, independientemente de la zona horaria del servidor

#### Scenario: Coherencia con inventario

- **WHEN** un reporte muestra existencias o movimientos
- **THEN** sus cantidades SHALL ser consistentes con las operaciones de inventario y el kardex registrados, sin inventar métricas financieras

#### Scenario: Filtro hacia otra empresa

- **WHEN** el filtro referencia un almacén o producto de otro tenant
- **THEN** el servidor SHALL denegar o excluir la referencia sin revelar datos ajenos

### Requirement: Exportación coherente

El sistema SHALL exportar los resultados filtrados y autorizados del reporte según el mismo orden de la vista, reutilizando las reglas de `corregir-filtros-y-exportacion`. La descarga SHALL comenzar en la primera coincidencia y aplicar el límite de exportación independientemente de la página abierta. Los formatos admitidos SHALL seguir las capacidades aprobadas de exportación. Los importes monetarios, si se incorporan, SHALL expresarse en céntimos.

#### Scenario: Exportar reporte filtrado

- **WHEN** un usuario autorizado exporta un reporte con filtros activos desde cualquier página
- **THEN** el archivo SHALL contener los mismos registros filtrados y autorizados de la empresa activa en su orden de consulta, hasta el límite informado junto al enlace

#### Scenario: Intento de exportación cruzada

- **WHEN** una petición de exportación incluye un filtro de otra empresa
- **THEN** el servidor SHALL impedir que el archivo contenga datos ajenos

#### Scenario: Descargar desde el reporte

- **WHEN** se muestra un reporte y el usuario activa el enlace de exportación
- **THEN** el navegador SHALL solicitar el CSV solo al activar el enlace y la página del reporte SHALL seguir abierta

### Requirement: Gráficos operativos con métricas definidas
El dashboard SHALL mostrar actividad diaria de unidades de entrada/salida en los últimos siete días calendario UTC (sin transferencias) y variantes con saldo positivo por almacén. SHALL usar exclusivamente datos del tenant y respetar permisos de lectura de movimientos/stock/almacenes. Cada representación gráfica SHALL tener una tabla HTML equivalente; no habrá polling ni dependencia externa de visualización.

#### Scenario: Actividad diaria en UTC
- **WHEN** un usuario con permiso de lectura de movimientos consulta el dashboard
- **THEN** el gráfico y su tabla SHALL mostrar unidades de entradas y salidas por día UTC durante siete días inclusivos, excluyendo transferencias

#### Scenario: Tenant y permisos
- **WHEN** un usuario consulta una visualización futura sin autorización o con contexto de otro tenant
- **THEN** el servidor SHALL impedir acceso o excluir datos ajenos sin revelarlos.

#### Scenario: Variantes con existencia por almacén
- **WHEN** un usuario tiene permiso de lectura de stock y almacenes
- **THEN** el dashboard SHALL mostrar por almacén la cantidad de variantes distintas con stock positivo y una tabla equivalente, sin sumar unidades de medida heterogéneas

#### Scenario: Sin permiso o sin movimientos
- **WHEN** el usuario carece del permiso o no existen filas para un período/dimensión
- **THEN** el bloque protegido SHALL omitirse o mostrar estado vacío/cero apropiado, sin omitir la alternativa tabular de los datos visibles

### Requirement: Totales de inventario exactos

El sistema MUST calcular y mostrar las cantidades agregadas de inventario sin imponer al total el rango de una fila individual. El CSV MUST conservar el mismo total exacto y las alertas MUST seguir comparando el stock con el mínimo global.

#### Scenario: Total superior al rango de una fila

- **WHEN** las existencias o movimientos válidos de un tenant suman más de 2 147 483 647 unidades
- **THEN** el Resumen, Reportes y CSV conservan los totales aplicables sin afectar las consultas de alertas ni los datos de otra empresa

### Requirement: Precisión de la valoración interna
El resumen MUST mostrar la suma exacta en céntimos de los saldos de una valoración interna completa y autorizada.

#### Scenario: Suma de saldos grandes
- **WHEN** la valoración interna está completa y la suma supera el rango seguro de JavaScript
- **THEN** el resumen MUST mostrar el importe total en soles con ambos decimales exactos

### Requirement: Vista previa de alertas del dashboard

El dashboard SHALL obtener en una misma consulta el total de alertas activas reconciliadas y el detalle de hasta las cinco más recientes de la empresa. El dashboard SHALL ofrecer acceso al listado completo solo a usuarios con permiso de lectura.

#### Scenario: Más de cinco alertas activas

- **WHEN** un usuario autorizado abre el dashboard de una empresa con más de cinco alertas activas
- **THEN** el dashboard muestra el total y hasta las cinco alertas activadas más recientemente, con orden estable por identificador si tienen la misma fecha

#### Scenario: Sin permiso o con alertas en otra empresa

- **WHEN** un usuario abre el dashboard
- **THEN** el sistema excluye las alertas de otras empresas y, si el usuario carece de permiso de lectura, omite la consulta, el conteo, la vista previa y su enlace

### Requirement: Recuperación y presentación de reportes filtrados

La página de reportes SHALL conservar controles editables al recibir filtros inválidos y mostrar únicamente opciones autorizadas de la empresa. SHALL indicar el error y ofrecer corregir o limpiar los filtros. Una consulta válida SHALL mostrar etiquetas en español y un estado si no hay filas. El CSV vacío SHALL conservar el encabezado y el orden de columnas. Cada respuesta SHALL comprobar las referencias del filtro y consultar sus filas en la misma vista de los datos.

#### Scenario: Rango de fechas invertido

- **WHEN** una persona envía un rango de movimientos cuya fecha inicial es posterior a la final
- **THEN** la página muestra el error y permite corregir las fechas enviadas sin abrir otro reporte

#### Scenario: Selección fuera de alcance

- **WHEN** un filtro identifica un almacén o producto de otra empresa o ya inexistente
- **THEN** la página muestra un error sin revelar el registro ni ofrecer la exportación de esa solicitud, y permite seleccionar una opción autorizada

#### Scenario: Reporte válido sin filas

- **WHEN** una consulta válida y autorizada no tiene coincidencias
- **THEN** la página muestra el estado vacío y la descarga CSV contiene solo los encabezados en su orden habitual

#### Scenario: Limpiar filtros del reporte

- **WHEN** una persona limpia los filtros desde una consulta de reportes
- **THEN** la página SHALL conservar el tipo de reporte activo y restablecer los controles, los resultados y la descarga a la consulta sin filtros

#### Scenario: Eliminación de una referencia durante la consulta

- **WHEN** se confirma la eliminación del producto o almacén filtrado después de que una solicitud haya comprobado que existe
- **THEN** la respuesta en curso SHALL conservar los resultados de la vista en la que comprobó la referencia. Una nueva consulta SHALL indicar que la referencia ya no está disponible. La exportación de esa nueva consulta SHALL devolver HTTP 400.

#### Scenario: Exportar desde una página que conserva una selección retirada

- **WHEN** la descarga desde un reporte abierto se rechaza porque sus filtros dejaron de ser válidos
- **THEN** la interfaz SHALL anunciar que la persona puede corregir los filtros y consultar el reporte desde «Ver reporte».

### Requirement: Etiquetas y cifras visibles de las comparaciones

El resumen SHALL mostrar cada barra de actividad y de stock por almacén junto a la fecha o almacén correspondiente y su cifra exacta en una tabla HTML. Las barras de entradas y salidas SHALL compartir una escala. Los filtros del reporte de movimientos SHALL identificar UTC antes de ejecutar la consulta.

#### Scenario: Comparación con datos operativos

- **WHEN** una persona autorizada abre el resumen con movimientos y existencias
- **THEN** cada día UTC tiene valores visibles de entradas y salidas, cada almacén con saldo tiene su nombre y total de variantes, y cada barra se puede atribuir a la cifra de su celda

#### Scenario: Vista angosta o lectura asistida

- **WHEN** se consulta la comparación en una pantalla angosta o con tecnología de asistencia
- **THEN** se pueden leer fechas, almacenes y cantidades sin depender de la forma o el color de las barras

#### Scenario: Filtrar movimientos cerca de medianoche

- **WHEN** una persona abre los filtros de movimientos o compara el reporte con el resumen
- **THEN** los campos de fecha indican UTC y las consultas conservan sus límites vigentes de día UTC

### Requirement: Agregación de la valoración de existencias actuales

La valoración interna SHALL agregar únicamente las posiciones con stock positivo de la empresa activa. La consulta SHALL devolver el total exacto y el estado de completitud como un resumen. La pantalla SHALL explicar la causa del estado incompleto.

#### Scenario: Existencias agotadas con valor residual histórico

- **WHEN** una posición sin stock conserva un importe en su historial
- **THEN** la posición no aporta importe al valor actual y el total es cero si la empresa carece de stock positivo

#### Scenario: Posición positiva con historial insuficiente

- **WHEN** una posición positiva carece de costo conocido o su saldo de Kardex vigente no coincide con las existencias
- **THEN** la interfaz muestra la valoración incompleta y explica la falta de respaldo del total

#### Scenario: Total superior al rango de un asiento

- **WHEN** la suma de posiciones correctamente valorizadas supera el rango de un importe individual de Kardex
- **THEN** el total de la empresa se presenta en soles con sus dos decimales exactos

### Requirement: Saldos por posición en Stock actual

«Stock actual» SHALL mostrar la cantidad física, la cantidad reservada y el saldo transferible por producto, variante y almacén. El saldo transferible SHALL seguir la misma regla de reservas y lotes vigentes que Control de stock. La tabla y el CSV SHALL identificar los tres valores y respetar los filtros autorizados.

#### Scenario: Reservas y existencias vencidas
- **WHEN** se consulta una posición con reservas o lotes vencidos
- **THEN** la cantidad física y la reservada SHALL conservarse y el saldo transferible SHALL coincidir con el de Control de stock

#### Scenario: Descargar el reporte filtrado
- **WHEN** se descarga «Stock actual» con filtros válidos
- **THEN** el CSV SHALL conservar los encabezados anteriores, añadir `reservedQuantity` y `available`, y contener los mismos valores y filas que la tabla

### Requirement: Navegación desde la fila al registro de origen

Los reportes de stock actual, por almacén, stock bajo y movimientos SHALL ofrecer enlaces a las posiciones o movimientos que respaldan sus filas a usuarios con permiso de lectura del destino. El destino SHALL mantener el alcance de la empresa activa. La exportación SHALL conservar sus columnas de datos declaradas.

#### Scenario: Investigar una posición de stock
- **WHEN** se sigue el enlace desde Stock actual o Por almacén para un producto con varias posiciones
- **THEN** Control de stock SHALL mostrar únicamente la posición de la variante y almacén indicados en la fila

#### Scenario: Investigar stock bajo
- **WHEN** se sigue el enlace de un producto desde Stock bajo
- **THEN** Control de stock SHALL mostrar únicamente las posiciones de ese producto de la empresa activa

#### Scenario: Investigar un movimiento con varias filas o sin referencia
- **WHEN** se sigue un enlace de un movimiento con varias filas en el reporte o con referencia vacía
- **THEN** el enlace SHALL abrir el movimiento asociado a esa fila por su identificador

#### Scenario: Investigar el lote de una fila de movimientos

- **WHEN** un asiento pertenece a un lote de la empresa, el producto, la variante y el almacén de la fila
- **THEN** el reporte SHALL mostrar el número junto al almacén y añadirlo al final del CSV. Para quien pueda leer Kardex, el número SHALL enlazar al historial filtrado por ese lote y movimiento.

#### Scenario: Asiento sin relación válida de lote

- **WHEN** un asiento carece de lote o su relación corresponde a otra posición o empresa
- **THEN** el reporte MUST conservar la fila y omitir el número y el enlace del lote. El campo del CSV MUST quedar vacío.

### Requirement: Respaldo del total en el último asiento de cada posición

La valoración interna SHALL usar el último asiento con secuencia de cada posición con saldo positivo. El asiento SHALL coincidir con la secuencia y la cantidad del stock y tener un saldo monetario positivo antes de incluirse en un total completo.

#### Scenario: La secuencia de stock quedó atrasada
- **WHEN** la secuencia de stock apunta a un asiento anterior, incluso si su cantidad y valor permitirían calcular un importe
- **THEN** el resumen SHALL mostrar la valoración incompleta. Para roles con permiso de lectura de Kardex SHALL ofrecer el enlace al diagnóstico de sus posiciones

### Requirement: Paginación de reportes de inventario

La vista SHALL consultar hasta 25 filas por página y una adicional para determinar si existe otra página. La persona SHALL poder llegar a todas las coincidencias, aun si el CSV está truncado.

#### Scenario: Avanzar con filtros aplicados

- **WHEN** una persona avanza o vuelve en el reporte
- **THEN** la vista muestra el tramo correspondiente del mismo orden y conserva el tipo y los filtros en la URL

#### Scenario: Ajustar filtros o abrir una página agotada

- **WHEN** se aplican o limpian filtros desde otra página, o se solicita una página fuera del resultado actual
- **THEN** la aplicación de filtros abre la primera página. Una página agotada indica el estado y ofrece volver a los resultados iniciales

#### Scenario: Consultar una tabla más ancha que la pantalla

- **WHEN** la tabla del reporte ocupa más ancho que el contenido visible
- **THEN** la región de resultados SHALL permitir desplazar las columnas con teclado y mostrar una indicación junto a la tabla en pantallas angostas

#### Scenario: Continuar desde el resultado con teclado

- **WHEN** la persona avanza o retrocede con el teclado o vuelve a la primera página desde una página agotada
- **THEN** el encabezado de resultados SHALL recibir el foco y el orden de Tab SHALL continuar a partir de ese encabezado.

### Requirement: Búsqueda de productos en reportes

El filtro SHALL consultar el producto aplicado por su identificador para preparar la página. Al abrir el selector o introducir un término, SHALL permitir buscar por nombre o SKU y mostrar hasta 20 coincidencias autorizadas de la empresa activa, incluidos los productos inactivos identificados.

#### Scenario: Abrir un reporte sin filtro de producto

- **WHEN** se abre la página y el selector está cerrado
- **THEN** el reporte SHALL preparar sus resultados y controles sin cargar el catálogo de productos

#### Scenario: Buscar fuera de las primeras opciones

- **WHEN** el usuario escribe el nombre o SKU de un producto local, incluso inactivo
- **THEN** puede encontrarlo y seleccionarlo con teclado. Una búsqueda fallida conserva el filtro y ofrece reintentar la consulta

#### Scenario: Mantener o quitar una selección

- **WHEN** se abre otra página o se corrigen las fechas de un reporte filtrado
- **THEN** se muestra el producto aplicado. El usuario puede quitar ese producto y aplicar el reporte con los demás filtros

### Requirement: Aplicación conjunta del tipo y los filtros de reporte

La página SHALL presentar el tipo de reporte y los filtros aplicables en un formulario con una única acción de consulta. Al cambiar de tipo, MUST mantener los valores editados y mostrar los campos aplicables. El envío SHALL incluir el tipo elegido y únicamente sus filtros aplicables, empezar en la primera página y usar la validación y los permisos del servidor. La descarga MUST corresponder a la consulta aplicada.

#### Scenario: Cambiar el tipo con filtros editados

- **WHEN** una persona selecciona un producto y un almacén y elige un reporte compatible
- **THEN** la consulta SHALL usar ese tipo y ambos filtros en un envío.

#### Scenario: Cambiar entre tipos con filtros distintos

- **WHEN** una persona elige Movimientos o Stock bajo antes de consultar
- **THEN** las fechas UTC SHALL mostrarse solo para Movimientos. Stock bajo MUST omitir el almacén. Al volver a un tipo compatible antes del envío, los campos SHALL recuperar sus valores editados.

#### Scenario: Limpiar o exportar filtros

- **WHEN** una persona limpia los filtros aplicados o editados
- **THEN** la página SHALL vaciar los controles y consultar la primera página del tipo elegido sin filtros. Si permanece en la misma consulta, el foco SHALL quedar en «Ver reporte».
- **WHEN** una persona descarga un CSV mientras está editando los controles
- **THEN** el CSV MUST corresponder al tipo y a los filtros de los resultados vigentes.

#### Scenario: Consultar el alcance mientras se editan filtros

- **WHEN** el formulario contiene un tipo o filtros aplicables distintos de los valores con los que se cargó
- **THEN** el formulario SHALL anunciar que hay cambios sin aplicar. Los resultados SHALL seguir mostrando el tipo y los filtros aplicados o indicar que la consulta se hizo sin filtros, incluso si la consulta válida está vacía.
- **AND** al restaurar los valores aplicados o cargar el nuevo reporte, el aviso de cambios pendientes SHALL desaparecer.

### Requirement: SKU de variante en reportes desglosados

Los reportes Stock actual, Por almacén, Por categoría y Movimientos SHALL mostrar el SKU de variante junto a su nombre. Su CSV MUST añadir `variantSku` al final y preservar el campo `sku` como SKU del producto. Stock bajo SHALL seguir agrupado por producto.

#### Scenario: Descargar posiciones por variante

- **WHEN** una persona consulta o descarga un reporte desglosado
- **THEN** las filas SHALL identificar la variante autorizada de cada saldo o movimiento sin cambiar sus cantidades, filtros u orden.

#### Scenario: Reporte desglosado sin resultados

- **WHEN** una consulta válida no tiene coincidencias
- **THEN** su CSV MUST incluir el nuevo encabezado en el mismo orden que un reporte con datos.

### Requirement: Resultado de la exportación del reporte

Al activar la exportación, la página SHALL indicar el progreso y el resultado de la descarga cerca del enlace. El control SHALL evitar solicitudes repetidas mientras prepara el CSV. La interfaz MUST anunciar el truncamiento efectivo y conservar el reporte al informar un fallo.

#### Scenario: Exportación truncada

- **WHEN** la consulta de exportación supera el límite de filas
- **THEN** el navegador SHALL descargar el CSV con el nombre devuelto por el servidor y la página SHALL indicar cuántas filas incluye el archivo.

#### Scenario: Fallo recuperable de exportación

- **WHEN** la solicitud de descarga falla
- **THEN** la página SHALL informar el problema y dejar disponible el enlace para reintentar.

#### Scenario: La sesión cambia durante la preparación del reporte

- **WHEN** se activa la descarga interactiva de un reporte y otra pestaña cambia la sesión antes de recibir el archivo
- **THEN** la interfaz MUST comprobar el contexto vigente antes de entregar el CSV, omitir la descarga e informar del cambio si la sesión, la empresa o el rol difieren

#### Scenario: Se aplica otra consulta durante la preparación

- **WHEN** una persona aplica otra consulta o abandona los resultados antes de que comience la descarga
- **THEN** la interfaz SHALL cancelar la preparación, omitir la descarga anterior y permitir la exportación de la consulta nueva cuando sus resultados estén visibles.

#### Scenario: Se cambia de página con la misma consulta aplicada

- **WHEN** una persona navega a otra página de las mismas coincidencias mientras se prepara el CSV
- **THEN** la descarga SHALL continuar y conservar el rango de la consulta aplicada.

### Requirement: Navegación desde las métricas del resumen

Las métricas de productos, almacenes y alertas activas SHALL enlazar a sus listados de la empresa activa. El enlace de stock bajo SHALL abrir el reporte de stock bajo con permiso para Reportes o las alertas filtradas por stock bajo con permiso de lectura de alertas. Si no existe un destino autorizado, la métrica SHALL seguir siendo legible sin enlace. El conteo, las alertas por stock bajo y el reporte SHALL utilizar la misma condición de stock bajo por producto.

#### Scenario: Acceso a los registros del resumen

- **WHEN** el usuario sigue un enlace de productos, almacenes o alertas activas
- **THEN** la vista SHALL listar registros autorizados de la empresa activa sin aplicar filtros adicionales

#### Scenario: Detalle de los productos con stock bajo

- **WHEN** el usuario sigue el enlace de productos con stock bajo
- **THEN** el sistema SHALL mostrar el reporte de stock bajo si tiene permiso de Reportes o el listado de alertas filtrado por stock bajo si tiene permiso de Alertas
- **AND** el resultado SHALL corresponder a productos activos cuyo inventario agregado está por debajo de su mínimo global

#### Scenario: Métrica sin destino autorizado

- **WHEN** el usuario puede leer la métrica de stock bajo y carece de permiso para ambos destinos
- **THEN** el valor y su etiqueta SHALL mostrarse sin enlace

### Requirement: Rastrear entradas y salidas del resumen

La comparación diaria SHALL sumar las unidades registradas en las mismas filas del reporte de movimientos. Las cifras positivas SHALL enlazar al reporte filtrado por tipo de movimiento y día UTC cuando la persona pueda verlo. La tabla y el CSV SHALL aplicar el filtro de tipo dentro del tenant activo.

#### Scenario: Abrir las entradas o salidas de un día

- **WHEN** una persona autorizada activa una cifra de entrada o salida
- **THEN** el formulario y el resultado SHALL usar ese tipo y el día UTC como ambos extremos del rango
- **AND** la suma de las filas que coinciden SHALL ser la cifra del resumen. Las transferencias quedan fuera de esas consultas

#### Scenario: Consultar o exportar por tipo

- **WHEN** una persona elige Entradas, Salidas o Transferencias y aplica, pagina o exporta el reporte
- **THEN** el resultado SHALL conservar el tipo junto al producto, almacén y fechas que se hayan aplicado. El selector solo se envía para Movimientos

#### Scenario: Cantidad cero o destino sin permiso

- **WHEN** la cantidad es cero o el usuario puede leer movimientos pero carece de permiso para ver Reportes
- **THEN** el resumen SHALL mostrar la cifra sin enlace

### Requirement: Rastrear variantes con existencias por almacén

El resumen SHALL contar las variantes con cantidad física positiva entre las posiciones válidas de la empresa activa. La cifra SHALL enlazar al reporte Por almacén con el almacén y ese saldo aplicados si la persona tiene permiso de Reportes. Stock actual y Por almacén SHALL admitir el filtro de existencias físicas en la tabla, paginación y CSV.

#### Scenario: Investigar la cifra de un almacén

- **WHEN** una persona autorizada abre el reporte desde la cifra del almacén
- **THEN** la consulta SHALL incluir únicamente las posiciones de ese almacén con cantidad física mayor que cero y una relación válida entre producto y variante. El conjunto de variantes SHALL coincidir con el que se contó en el resumen
- **AND** la consulta SHALL incluir el stock positivo reservado o vencido. El filtro se basa en stock físico

#### Scenario: Cambiar, paginar o exportar los filtros

- **WHEN** se aplica el filtro «Con existencias físicas» en Stock actual o Por almacén
- **THEN** la tabla y el CSV conservan ese filtro junto a producto y almacén. El selector permanece visible en los reportes por posición y la consulta general incluye saldos agotados

#### Scenario: Referencia histórica inválida o falta de permiso

- **WHEN** una posición tiene una referencia de producto, variante o almacén inválida o ajena
- **THEN** el conteo, la tabla y su CSV MUST excluir la posición sin exponer datos ajenos
- **AND** el resumen SHALL mostrar la cifra sin enlace a quienes puedan consultarla y carezcan de permiso de Reportes

### Requirement: Coherencia de existencias físicas con el mínimo global

El Resumen, la tabla y el CSV de Stock bajo SHALL usar el mismo saldo físico de la ficha del producto. Cada fila sumada MUST corresponder a la empresa activa, a una variante del producto y a un almacén autorizado. El reporte SHALL identificar la cantidad física y el mínimo global.

#### Scenario: Una posición histórica contiene una referencia incompatible

- **WHEN** una posición vincula el producto con una variante ajena o de otro producto, o con un almacén ajeno
- **THEN** el Resumen, la tabla y el CSV MUST excluir esa cantidad al evaluar el mínimo. La vista de stock abierta por el producto SHALL mostrar únicamente sus posiciones válidas sin revelar datos ajenos.

#### Scenario: Un producto tiene existencias reservadas, vencidas o en un almacén inactivo

- **WHEN** esas unidades pertenecen a posiciones válidas de un producto activo
- **THEN** la comparación con el mínimo global SHALL incluirlas como existencias físicas. Un producto activo sin posiciones válidas SHALL conservar un saldo de cero.

#### Scenario: Comparar existencias y mínimo en móvil

- **WHEN** una persona abre Stock bajo a 320 px
- **THEN** cada fila SHALL presentar el nombre enlazado y el SKU junto al mínimo y la cantidad física sin desplazamiento horizontal. El CSV SHALL conservar su esquema de columnas.

### Requirement: Referencias verificadas para una valoración completa

Cada posición con saldo positivo evaluada para la valoración interna MUST pertenecer a la empresa activa y vincular un producto, una variante de ese producto y un almacén de la misma empresa. Un asiento con secuencia, cantidad e importe compatibles solo SHALL respaldar una posición cuyas referencias se puedan verificar.

#### Scenario: Un asiento coincide con una posición inconsistente

- **WHEN** una posición positiva vincula una referencia ajena o una variante de otro producto, aunque tenga un asiento coincidente
- **THEN** el Resumen SHALL mostrar «Valoración incompleta» y explicar que hay referencias por revisar. MUST omitir el total monetario hasta que quede respaldado.

### Requirement: Acceso al diagnóstico desde el motivo de valoración incompleta

La valoración incompleta SHALL enlazar cada grupo de causas presente al diagnóstico filtrado para quienes tengan permiso de lectura de Kardex.

#### Scenario: El resumen detecta referencias y saldos por revisar

- **WHEN** una persona autorizada consulta una valoración incompleta por referencias y por costos o saldos
- **THEN** cada enlace SHALL abrir el grupo correspondiente de posiciones de la empresa activa
