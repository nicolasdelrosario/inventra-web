## Why

Una respuesta de listado incompleta puede interrumpir la ficha. Una respuesta exitosa de descarga puede llegar sin confirmar que contiene el archivo solicitado.

## What Changes

- Validar los metadatos del listado y permitir recuperarlo si el formato recibido es inesperado.
- Verificar la identidad de la descarga antes de entregar el archivo al navegador.
- Rechazar los bytes de almacenamiento que no coincidan con la longitud declarada.

## Capabilities

### New Capabilities

### Modified Capabilities

- `adjuntos` amplía la verificación del listado y de la descarga.

## Impact

Lecturas de adjuntos históricos en cliente, API y almacenamiento. Las cargas y los borrados pertenecen a los requisitos existentes de solo lectura.
