## ADDED Requirements

### Requirement: Diagnóstico de referencias inconsistentes en posiciones con saldo

El diagnóstico de valoración SHALL identificar las posiciones positivas de la empresa activa con referencias inconsistentes. Los nombres y enlaces SHALL basarse en registros verificados de esa empresa.

#### Scenario: Posición positiva con una variante o almacén incompatibles

- **WHEN** la consulta detecta referencias inválidas en una posición de stock
- **THEN** el diagnóstico SHALL explicar la causa y mostrar los datos verificables. El enlace a la fila local de stock SHALL exigir permiso de lectura de stock y el enlace a Kardex SHALL mostrarse únicamente cuando se pueda verificar la posición completa.
