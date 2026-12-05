## Why

Al iniciar una descarga, el botón de adjunto pierde el foco del teclado. El reintento del listado tampoco indica que hay una consulta en curso. La descarga necesita confirmar la sesión activa al terminar la espera.

## What Changes

- Mantener el foco y mostrar el estado mientras se reintenta una consulta o se descarga un archivo.
- Asociar cada error de descarga al control del archivo correspondiente.
- Confirmar la sesión antes de entregar el archivo al navegador, con el mismo aviso que las exportaciones cuando cambia la empresa o la sesión.

## Capabilities

### Modified Capabilities

- `adjuntos` incorpora la navegación de teclado y la confirmación de la descarga al terminar.

## Impact

Sección de adjuntos históricos de las fichas. El cambio se limita a la interacción de lectura y al manejo de la sesión de descarga.
