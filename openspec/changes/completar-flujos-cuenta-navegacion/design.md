## Context

Ver propuesta y especificación. La persona prestadora es persona natural en Perú; el producto sirve a pymes y sus trabajadores autorizados. Se pueden redactar borradores privados de términos y privacidad con campos pendientes, pero no publicarlos ni vincularlos sin revisión legal. La identidad legal, RUC, contacto, alojamiento y subencargados todavía no están confirmados.

## Goals / Non-Goals

**Goals:** definir límites observables seguros y redactar documentación legal de trabajo sin presentarla como aprobada.

**Non-Goals:** ofrecer asesoría legal, publicar los borradores, fijar datos personales/tributarios pendientes, aprobar registro público, perfil editable o invitaciones; no ampliar permisos ni cambiar persistencia.

## Decisions

- Tratar el retiro/ocultación como estado seguro de enlaces o controles sin destino aprobado, en vez de crear destinos placebo.
- Guardar términos/privacidad como archivos de borrador en `docs/legal/`, con aviso visible de «No publicar sin revisión legal» y marcadores TODO; no crear rutas ni enlaces públicos.
- No convertir la API de registro existente en una decisión de producto. La política actual de acceso y el onboarding de cuentas sin empresa se mantienen hasta decidir registro público y controles de abuso.
- Mantener autorización en servidor como límite de confianza. Selectores de reporte, si se incluyen, muestran etiquetas legibles; su valor se valida contra el tenant en servidor para páginas y exportaciones.
- No crear capability delta separadas: los hallazgos forman una única superficie de navegación y flujos de cuenta.

## Risks / Trade-offs

- [Ocultar controles puede reducir descubribilidad de funciones deseadas] → habilitarlos solo al aprobar destino, comportamiento y permisos.
- [El selector de reporte puede mostrar datos de tenant incorrecto si valida solo en cliente] → obtener opciones bajo tenant activo y validar de nuevo en servidor en lectura/exportación.
- [La API de registro podría seguir accesible aunque no haya pantalla] → decisión bloqueante: evaluar y definir política de acceso/abuso para el endpoint antes de aprobar la experiencia pública; esta propuesta no cambia el endpoint.

## Migration Plan

No se propone migración de datos ni esquema. En implementación, retirar/ocultar elementos no aprobados sin alterar rutas o permisos existentes; desplegar selectores únicamente después de probar validación de tenant en consulta y exportación.

## Open Questions

Las decisiones de registro público, perfil, invitaciones, permisos configurables y contenido legal bloquean únicamente la habilitación de cada superficie nueva correspondiente; no bloquean la reparación de navegación ni modifican el onboarding existente.
