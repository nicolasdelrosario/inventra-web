## Why

Las rutas públicas, el onboarding y las pantallas operativas acumulan inconsistencias visuales y problemas de navegación/estado que hacen más difícil completar tareas con confianza. Se solicita una pasada integral de UX/UI, con inspección de páginas reales y datos de prueba locales, sin alterar los permisos ni las reglas de inventario.

## What Changes

- Revisar y corregir los problemas comprobables de jerarquía, accesibilidad, estados, navegación y adaptación móvil en todas las rutas de la aplicación.
- Eliminar afirmaciones, métricas y testimonios comerciales que no tengan evidencia aprobada; aclarar los destinos de los CTA.
- Crear una cuenta y datos sintéticos solo en la base local `inventra_db` para probar onboarding y páginas protegidas; no habilitar registro público ni incluir credenciales en el repositorio.
- Mantener la lógica de negocio, aislamiento multiempresa, seguridad de sesión, rutas y APIs.

### Criterios de aceptación

- Cada página inventariada se abre y revisa en escritorio y móvil; no presenta desbordamiento horizontal ni elementos interactivos inaccesibles por teclado.
- Las páginas con datos muestran estados de carga, vacío y error comprensibles donde corresponda; los formularios conservan entradas y permiten corregir errores.
- Métricas, testimonios y garantías de marketing solo se muestran si están aprobados; los CTA describen su destino.
- Se prueban con una cuenta local propia los flujos sin empresa, con empresa y con selección de empresa, manteniendo cerrado el registro público.
- Lint, typecheck, build y pruebas focalizadas pasan; las limitaciones quedan documentadas.

## Capabilities

### New Capabilities

- `experiencia-global`: experiencia coherente, accesible y adaptable a través de las rutas públicas y operativas de Inventra.

### Modified Capabilities

## Impact

Páginas de `src/app/`, componentes compartidos de `src/components/`, `src/config/landing.ts`, pruebas de interfaz y los archivos OpenSpec de acceso. Sin dependencias, cambios de API ni esquema previstos. Los datos de prueba se crean únicamente en la base local verificada.
