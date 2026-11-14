# Proposal

## Why

La ruta pública `/demo` está desactivada y no existe una forma segura de explorar Inventra sin una cuenta. Se necesita una demostración con información ficticia, operaciones reales del dominio y aislamiento estricto para cada visitante.

## What Changes

- Crear un espacio demo temporal e independiente por visitante y cargar catálogos, productos, lotes y operaciones representativas.
- Permitir el uso de vistas y operaciones del inventario dentro del espacio, aplicando los servicios, permisos y validaciones existentes.
- Marcar la sesión como demo, impedir efectos externos (incluidos correos e invitaciones) y limitar recursos y creación.
- Caducar demos a las 2 horas; limpiar las caducadas automáticamente y de forma idempotente.
- Exponer el acceso a la demo desde el Hero de la landing y programar la limpieza con Vercel Schedules cada 15 minutos.
- Sustituir el requisito de mantener la demo pública desactivada por acceso sin credenciales compartidas ni exposición de datos reales.

Fuera de alcance: datos reales, acceso compartido, registro público de cuentas, cambios a permisos ordinarios, adjuntos externos, importación/exportación, e incrementar la duración de una demo.

## Capabilities

### New Capabilities

- `demostracion-temporal`: creación, uso, límites, aislamiento, caducidad y limpieza de espacios públicos de demostración.

### Modified Capabilities

- `acceso-y-membresias`: permitir acceso demo aislado sin credenciales fijas y bloquear acciones de cuenta y efectos externos en ese contexto.

## Impact

- Afecta la ruta `/demo`, autorización/sesiones, creación de empresas y membresías, servicios API, esquema y migraciones PostgreSQL, llamadas de email y el ciclo de limpieza.
- Se requieren pruebas unitarias, integración contra PostgreSQL desechable y verificación de navegador móvil/escritorio.

## Criterios de aceptación

- Un visitante crea una demo y opera sus datos; una segunda sesión obtiene otro tenant y no puede leer ni alterar el primero.
- La carga inicial refleja existencias, lotes, compras, movimientos, kardex, reportes y alertas coherentes.
- A las 2 horas la demo deja de autorizar solicitudes y se elimina automáticamente sin afectar empresas no demo.
- La landing permite iniciar una demo sin registro y Vercel programa la limpieza autenticada de datos vencidos.
- Se aplican cuotas: 3 demos por IP por hora, 100 productos, 500 movimientos y 10 almacenes por espacio.
- Lint, typecheck, build, pruebas focalizadas, pruebas de integración aisladas y recorrido de navegador quedan verificados.
