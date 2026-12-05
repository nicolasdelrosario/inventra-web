# Proposal

## Why

Una descarga pendiente de una tabla o ficha puede terminar después de que la persona cambie de vista. El archivo llega a una pantalla que ya no muestra la consulta o el registro de origen.

## What Changes

- Detener la entrega del CSV al salir de la tabla que inició la descarga.
- Cancelar la descarga de un adjunto al abandonar su ficha o cambiar de registro.
- Mantener el alcance elegido si se pagina o cambia la selección dentro de la misma tabla.

## Capabilities

### Modified Capabilities

- `filtros-y-exportacion` define la cancelación al dejar la tabla.
- `adjuntos` define la cancelación al abandonar la ficha o cambiar de registro.

## Impact

Interfaz de exportación de tablas y descarga de adjuntos. El flujo de Reportes comparte la cancelación al desmontar el control. La comprobación de la sesión y los permisos del servidor siguen vigentes.
