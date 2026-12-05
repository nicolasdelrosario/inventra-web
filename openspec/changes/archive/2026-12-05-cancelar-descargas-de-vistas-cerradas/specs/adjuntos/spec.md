## MODIFIED Requirements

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
