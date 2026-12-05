# Proposal

## Why

Al abrir directamente Stock o Lotes, React puede descartar el HTML inicial del panel y reconstruirlo en el navegador. Se observó el error 418 en una compilación de producción durante la hidratación del contenedor de la ruta.

## What Changes

- Aislar la carga de la ruta dentro del contenedor de contenido del panel.
- Comprobar en navegador las cargas directas, la recarga de Stock y la navegación por teclado.

## Capabilities

### New Capabilities

### Modified Capabilities

- `experiencia-global` incorpora la hidratación del contenido de las rutas protegidas.

## Impact

El alcance comprende el layout protegido y sus pruebas de navegador. La actualización de dependencias y los cambios de sesión quedan fuera de alcance.
