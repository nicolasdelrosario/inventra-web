## Why

Login, recuperación y onboarding usan tratamientos visuales diferentes, incluidos fondos decorativos y fotografías de marcador, lo que dificulta una experiencia coherente. Se desea una interfaz inspirada en Coral que conserve la identidad morada de Inventra y ayude a completar tareas sin alterar su seguridad.

## What Changes

- Refinar las páginas existentes de login, recuperación y creación/selección de empresa con una dirección coherente inspirada en Coral, adaptada al uso operativo de Inventra.
- Reutilizar el tema morado, tokens y componentes shadcn existentes; mantener contenido y comportamiento auténticos, sin copiar marcas o datos de referencia.
- Asegurar formularios, estados y navegación utilizables con teclado y en móviles y escritorio, conservando sesiones, límites y seguridad de recuperación.
- Quedan fuera el rediseño del dashboard, registro público, nuevas capacidades de cuenta y cambios de backend.

### Criterios de aceptación

- Los cinco recorridos conservan sus acciones y mensajes relevantes y muestran una identidad visual coherente sin fotografías externas de marcador.
- Las páginas se verifican en anchos móvil y escritorio; controles, etiquetas, errores y foco permanecen accesibles y sin desbordamiento horizontal.
- Los flujos de recuperación conservan `noindex`, protección de token y respuestas genéricas; los usuarios sin empresa mantienen acceso al onboarding.

## Capabilities

### New Capabilities

- `experiencia-acceso`: presentación coherente, adaptable y accesible de los flujos de acceso existentes.

### Modified Capabilities

## Impact

Páginas de `src/app/(auth)/`, componentes de autenticación y empresas, pruebas focalizadas y posibles archivos de contexto de diseño. Sin nuevas dependencias ni cambios de esquema o API previstos.
