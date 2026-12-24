## Why

El repositorio exige documentar los cambios con OpenSpec, pero todavía no tenía configuración ni flujo integrado. Este cambio inicializa el flujo para que las propuestas futuras sean consistentes y verificables.

## What Changes

- Inicializar OpenSpec con el esquema `spec-driven`, idioma español e integración de OpenCode.
- Configurar el contexto técnico conocido de Inventra y reglas concisas para propuestas, especificaciones y tareas.
- Actualizar las instrucciones del repositorio para usar el flujo y comandos realmente disponibles.

**Criterios de aceptación:** el CLI detecta la raíz y el esquema; los comandos y skills de OpenCode generados están presentes; la propuesta de bootstrap se valida; y las instrucciones del repositorio enlazan con la configuración.

**Fuera de alcance:** cambios funcionales del producto, especificaciones que afirmen comportamientos actuales sin verificar, instalación o actualización del CLI, dependencias y archivado automático de esta propuesta.

## Capabilities

### New Capabilities

Ninguna: este cambio solo configura herramientas y documentación, sin cambiar comportamiento del producto.

### Modified Capabilities

Ninguna.

## Impact

Archivos de configuración e instrucciones (`openspec/config.yaml`, `AGENTS.md`), artefactos de propuesta en `openspec/changes/configurar-openspec/` y archivos de integración de OpenCode en `.opencode/`. No cambia código funcional, API, dependencias ni datos.
