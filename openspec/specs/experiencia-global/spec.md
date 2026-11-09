# Experiencia global Specification

## Purpose

Proveer una experiencia comprensible, accesible y consistente en las superficies públicas y operativas de Inventra, sin debilitar seguridad ni ocultar los estados reales del sistema.

## Requirements

### Requirement: Interacción accesible y adaptable
Las páginas MUST permitir navegar los controles interactivos con teclado, exponer su estado a tecnologías de asistencia y adaptar el contenido al ancho de pantalla sin desplazamiento horizontal.

#### Scenario: Navegación por teclado
- **WHEN** una persona recorre una página usando solo teclado
- **THEN** el foco visible sigue el orden de lectura y no cae en controles ocultos o colapsados

#### Scenario: Vista móvil
- **WHEN** una persona abre una página operativa en una pantalla estrecha
- **THEN** el contenido y las acciones principales siguen disponibles sin desbordamiento horizontal

### Requirement: Estados de contenido y formularios
Las páginas MUST comunicar estados de carga, error, vacío y éxito pertinentes a la tarea, y MUST permitir corregir errores de formulario sin perder datos ingresados cuando la solicitud no se completa.

#### Scenario: Lista vacía o en carga
- **WHEN** una lista todavía carga o no contiene registros
- **THEN** la página comunica el estado y ofrece la acción siguiente pertinente cuando exista

#### Scenario: Error de validación
- **WHEN** un formulario recibe datos inválidos o la operación falla
- **THEN** el error se comunica junto al control afectado o en un estado anunciado y los datos ingresados se conservan para reintento

### Requirement: Contenido comercial verificable
La página pública MUST presentar como hechos únicamente métricas, testimonios y garantías que tengan evidencia aprobada, y MUST describir con claridad los destinos externos de sus acciones principales.

#### Scenario: Prueba comercial sin respaldo
- **WHEN** una métrica, testimonio o garantía no tiene evidencia aprobada
- **THEN** no se presenta como hecho ni como experiencia real de clientes

#### Scenario: Acción que sale del sitio
- **WHEN** un CTA abre un canal externo
- **THEN** su etiqueta o contexto informa el destino antes de activar la acción

### Requirement: Seguridad y comportamiento de dominio conservados
Las mejoras visuales MUST conservar las autorizaciones, separación por tenant, registro público cerrado, protecciones de sesión y reglas de existencias/lotes/kardex.

#### Scenario: Prueba de rutas protegidas
- **WHEN** una persona de prueba no tiene sesión o intenta acceder a datos de otro tenant
- **THEN** el sistema conserva las respuestas de autorización existentes y no revela datos de otra empresa

#### Scenario: Registro público
- **WHEN** una persona no autenticada intenta crear una cuenta desde la web pública
- **THEN** el registro continúa cerrado

#### Scenario: Selección de empresa sin sesión
- **WHEN** una persona sin una sesión válida abre la selección de empresa
- **THEN** se redirige al inicio de sesión sin intentar cargar membresías en segundo plano
