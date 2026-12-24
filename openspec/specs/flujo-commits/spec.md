# Flujo de commits Specification

## Purpose

Establece cómo los agentes documentan y consolidan cambios completados en el historial Git del repositorio, manteniendo commits revisables y evitando incluir trabajo ajeno.

## Requirements

### Requirement: Commits correspondientes a cambios completados
Los agentes SHALL crear los commits correspondientes después de completar y verificar una feature, corrección u otro cambio solicitado.

#### Scenario: Cambio verificado
- **WHEN** el cambio solicitado está completo y sus verificaciones pertinentes han terminado
- **THEN** el agente crea uno o más commits atómicos que cubren únicamente el alcance del cambio

### Requirement: Mensajes acordes a la convención del repositorio
Los agentes SHALL usar mensajes en inglés con formato `<tipo>: :<emoji>: <descripción>` y SHALL consultar el historial reciente si hay duda sobre la convención vigente.

#### Scenario: Commit de cambio
- **WHEN** el agente crea un commit
- **THEN** su mensaje sigue el formato acordado, por ejemplo `feat: :sparkles: implement CRUD operations and UI components` o `fix: :bug: conditionally render devtools provider in production`

### Requirement: Staging y publicación seguros
Los agentes SHALL incluir únicamente archivos relacionados con el cambio y sus especificaciones o pruebas asociadas, SHALL excluir trabajo ajeno y secretos, y SHALL NOT publicar mediante push sin solicitud explícita.

#### Scenario: Hay archivos ajenos modificados
- **WHEN** el agente prepara commits y el árbol contiene cambios no relacionados
- **THEN** deja esos cambios fuera del staging y de los commits

#### Scenario: Verificación bloqueada
- **WHEN** una verificación pertinente falla o no puede ejecutarse
- **THEN** el agente no declara el cambio listo ni oculta el resultado; resuelve el fallo o explica el bloqueo antes de cerrar

#### Scenario: Push no solicitado
- **WHEN** los commits locales están completos
- **THEN** el agente no ejecuta push salvo que el usuario lo haya solicitado explícitamente
