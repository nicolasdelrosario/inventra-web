## Context

Ver `proposal.md` y `specs/experiencia-global/spec.md`. La app tiene rutas públicas, auth/onboarding y más de veinte páginas protegidas; existe un layout compartido de acceso morado y el dashboard usa componentes de dominio/shadcn.

## Goals / Non-Goals

**Goals:** corregir defectos de UX observables y reutilizar patrones existentes, revisando rutas auténticas con una cuenta local de prueba.

**Non-Goals:** reescribir reglas de negocio, abrir registro/invitaciones, alterar autorización o aislamiento tenant, rediseñar toda la marca ni cambiar APIs/esquema.

## Decisions

- Auditar en grupos de rutas (públicas/auth, inventario/almacenes, operaciones, administración/reportes) y corregir primero componentes compartidos que expliquen varios fallos. Alternativa descartada: aplicar cambios visuales masivos sin evidencia por página.
- Mantener shadcn, tokens morados y convenciones presentes; limitar cambios globales a defectos compartidos, y preferir arreglos locales donde difieran las necesidades de dominio.
- Crear un usuario sintético sin membresías y sus empresas de prueba solo tras comprobar que la conexión apunta a `localhost` y a `inventra_db`; no crear credenciales públicas, ni modificar cuentas ajenas, ni guardar la contraseña en archivos/memoria.
- Retirar claims no aprobados en vez de convertirlos en datos “de ejemplo” sin confirmar que sean sintéticos. El CTA de inicio debe nombrar WhatsApp si abre WhatsApp.
- Verificar rutas con el navegador y estados representativos, además de lint/typecheck/build y las pruebas existentes; no considerar un detector limpio prueba de calidad.

## Risks / Trade-offs

- [La cuenta local de revisión deja datos de prueba persistentes] → usar email y nombres claramente sintéticos, registrar lo creado y no borrar datos fuera de ese ámbito.
- [Una corrección de shell afecta múltiples páginas] → probar páginas representativas y luego recorrer todo el inventario de rutas.
- [Algunas páginas requieren roles/datos no disponibles] → informar qué combinaciones no se pudieron cubrir; no eludir autorización.

## Migration Plan

Sin migración ni despliegue de datos. Los cambios de interfaz son reversibles por código; las cuentas y empresas locales de QA quedan limitadas a `inventra_db`.
