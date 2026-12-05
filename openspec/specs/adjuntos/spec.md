# adjuntos Specification

## Purpose
Conservar el acceso privado a adjuntos históricos sin permitir nuevas cargas ni eliminar datos existentes.

## Requirements

### Requirement: Acceso de solo lectura a adjuntos históricos
El sistema SHALL permitir listar y descargar adjuntos históricos únicamente con autorización vigente sobre la entidad asociada y aislamiento por empresa. El sistema SHALL NOT permitir nuevas cargas, eliminación de adjuntos ni publicación de URLs permanentes.

#### Scenario: Usuario autorizado consulta adjuntos históricos
- **WHEN** un usuario con permiso de lectura consulta adjuntos de una entidad de su empresa
- **THEN** el sistema SHALL listar metadatos no sensibles y permitir descargar el contenido mediante el servidor

#### Scenario: Usuario sin autorización solicita acceso
- **WHEN** un usuario de otra empresa o sin permiso de lectura solicita listar o descargar un adjunto
- **THEN** el servidor SHALL denegar el acceso sin revelar el contenido ni la ubicación interna

#### Scenario: Cliente intenta cargar o eliminar un adjunto
- **WHEN** un cliente envía una petición de escritura de adjuntos
- **THEN** el sistema SHALL rechazarla sin modificar objetos ni metadatos

### Requirement: Preservación de datos y almacenamiento históricos
El sistema SHALL conservar objetos existentes, filas de adjuntos, cola histórica, esquema y migraciones. No SHALL ejecutar procesos automáticos que borren objetos o metadatos. La configuración de almacenamiento necesaria para leer buckets históricos SHALL mantenerse.

#### Scenario: Despliegue de la modalidad de solo lectura
- **WHEN** se despliega la retirada de cargas y borrados
- **THEN** los datos y objetos históricos SHALL permanecer intactos y consultables con autorización

#### Scenario: Logo de empresa configurado por URL
- **WHEN** se edita la información de empresa
- **THEN** el sistema SHALL mostrar el logo existente por URL sin ofrecer un selector de archivo

### Requirement: Consulta recuperable de adjuntos históricos

La sección de adjuntos SHALL mostrar el resultado o el estado de carga de la entidad activa. Los fallos temporales de consulta o descarga SHALL permitir un reintento desde la misma ficha. Los controles de descarga SHALL identificar el archivo y la sesión de demostración SHALL omitir la sección y su consulta.

#### Scenario: Fallo temporal del listado
- **WHEN** la consulta de adjuntos falla y la persona la reintenta
- **THEN** la ficha SHALL mostrar el resultado actualizado de la misma entidad cuando el servicio vuelva a responder

#### Scenario: Fallo temporal de una descarga
- **WHEN** falla una descarga de un archivo histórico
- **THEN** la ficha SHALL mostrar el error, conservar visible la lista y permitir descargar el archivo autorizado al reintentar con éxito

#### Scenario: Abrir una ficha en la demo
- **WHEN** se abre una ficha desde un espacio de demostración
- **THEN** la ficha SHALL omitir la sección y la consulta de adjuntos históricos

### Requirement: Seguimiento de las consultas y descargas de adjuntos

La interfaz SHALL anunciar los reintentos y descargas en curso, evitar activaciones repetidas y conservar el foco del teclado. Antes de entregar una descarga al navegador, SHALL comprobar que la sesión vigente coincide con la que inició la consulta.

#### Scenario: Recuperar el listado con teclado

- **WHEN** la persona reintenta una consulta fallida desde el teclado y mantiene el foco en el botón
- **THEN** el botón conserva el foco mientras espera. Si la consulta se recupera, la ficha SHALL colocar el foco en el encabezado de Adjuntos para continuar con el resultado

#### Scenario: Recuperar una descarga

- **WHEN** la descarga de un adjunto tarda o falla
- **THEN** la ficha SHALL identificar la descarga en curso y asociar el error al botón de ese adjunto, que permanece disponible para otro intento al terminar

#### Scenario: Consultar nombres largos en una pantalla estrecha

- **WHEN** un nombre de archivo ocupa varias líneas
- **THEN** la fila SHALL mantener la acción alineada a la derecha y mostrar el nombre y el error, si lo hay, dentro del ancho disponible

#### Scenario: La sesión cambia durante la espera

- **WHEN** la confirmación de sesión indica que el espacio activo cambió mientras se completaba una descarga
- **THEN** la ficha MUST impedir la descarga y mostrar el aviso de sesión actualizada

#### Scenario: Abandonar la ficha mientras se prepara un archivo

- **WHEN** la persona abandona la ficha o cambia de registro antes de recibir el adjunto
- **THEN** la interfaz SHALL cancelar la preparación anterior y SHALL permitir descargar archivos desde la ficha vigente.

### Requirement: Verificación de respuestas para adjuntos históricos

La ficha SHALL validar los metadatos antes de mostrarlos y confirmar que la respuesta de descarga corresponde al archivo solicitado. El servidor MUST comprobar que los bytes leídos del almacenamiento coinciden con la longitud declarada cuando está disponible.

#### Scenario: Listado con formato inesperado

- **WHEN** la ficha recibe un listado que no contiene metadatos válidos
- **THEN** SHALL conservar disponible la ficha y ofrecer reintentar la consulta

#### Scenario: La descarga no se puede confirmar

- **WHEN** el almacenamiento devuelve un cuerpo de longitud distinta a la declarada o el navegador recibe una respuesta que no confirma el archivo solicitado
- **THEN** el sistema MUST impedir la descarga y la ficha SHALL conservar disponible el reintento en la fila del archivo
