## Why

Los grupos del sidebar que contienen subopciones navegan hoy a la ruta de su primer destino al pulsar el nombre del grupo. Esto impide que Inventario funcione como un control de despliegue; el usuario espera que el grupo solo abra o cierre sus opciones.

## What Changes

- Hacer que el nombre y el indicador de los grupos con subopciones abran o cierren el grupo, sin cambiar de ruta.
- Permitir que solo un grupo con subopciones permanezca abierto a la vez.
- Mantener los enlaces de cada opción hija como los únicos destinos de navegación dentro del grupo.
- Aplicar el mismo comportamiento a Inventario, Almacenes, Operaciones y Configuración.
- Mantener sin cambios los elementos del sidebar que no tienen subopciones y la apertura automática del grupo que contiene la ruta actual.

## Acceptance Criteria

- Pulsar Inventario, Almacenes, Operaciones o Configuración alterna su submenú y conserva la ruta actual.
- Abrir un grupo cierra cualquier otro grupo que estuviera abierto.
- Pulsar una opción hija navega a su ruta existente.
- Los grupos siguen siendo operables por teclado y exponen su estado expandido; enlaces directos conservan su comportamiento.

## Capabilities

### New Capabilities

### Modified Capabilities
- `experiencia-global`: precisar el comportamiento de los grupos desplegables de la navegación operativa.

## Impact

Cambio localizado en `src/app/(protected)/dashboard/components/layout/sidebar/sidebar-main.tsx`, su prueba de navegación y OpenSpec. Sin cambios en rutas, permisos, datos ni dependencias.
