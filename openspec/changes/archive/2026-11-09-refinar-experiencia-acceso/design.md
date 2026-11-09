## Context

El login usa un fondo animado y formulario propio; recuperación usa tarjetas separadas y onboarding usa una imagen remota de marcador. `src/app/globals.css` contiene tokens shadcn con primario morado. Ver `proposal.md` y la especificación para el alcance.

## Goals / Non-Goals

**Goals:** una experiencia coherente, usable y verificable en las cinco rutas sin comprometer funcionalidades existentes.

**Non-Goals:** replicar contenido, marca o activos de Coral, rediseñar el dashboard, modificar API o imponer una librería adicional.

## Decisions

- Usar Coral como referencia de jerarquía clara y composición expresiva, traducida al morado existente; el login y onboarding son superficies operativas, no una landing de ventas. Alternativa descartada: copiar la maqueta o paleta literalmente.
- Usar componentes y tokens locales de shadcn y compartir únicamente la estructura que realmente se repita. Evitar cambios de tokens globales que afecten el resto de la aplicación.
- Mantener formularios, rutas, gestión de estado y controles de seguridad actuales; modificar solo lo necesario para accesibilidad y presentación. Eliminar imágenes remotas de marcador en onboarding.
- Inicializar Impeccable con contexto de producto confirmado por el usuario antes de un rediseño visual; registrar decisiones solo después de verificar la implementación.
- Verificar la interfaz real con datos sintéticos y navegador en móvil y escritorio; las pruebas automatizadas no sustituyen la revisión visual.

## Risks / Trade-offs

- [Rediseño bloquea o degrada recuperación] → conservar rutas, protección del token y pruebas existentes.
- [Cambios de estilo afectan dashboard] → limitar estilos y componentes al alcance, conservar los tokens globales.
- [Dependencias visuales externas fallan] → reutilizar activos propios y no depender de fotos de marcador.
- [Cuotas de IP no activas sin proxy confiable] → no presentar la revisión visual como validación de seguridad de despliegue.
