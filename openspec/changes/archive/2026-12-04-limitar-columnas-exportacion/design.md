## Context

El navegador conoce el orden de columnas de su tabla. Para la exportación completa, la acción consulta los servicios del tenant activo y proyecta las filas antes de enviarlas al navegador.

## Decisions

- Declarar los campos exportables por recurso y usarlos para proyectar cada fila en el servidor. El navegador conserva el orden y las exclusiones de la tabla al escribir el CSV.
- Reutilizar las conversiones actuales para nombres relacionados, importes y estados. Proyectar las listas relacionadas al texto que usa la celda exportada.
- Comparar en pruebas las definiciones de columnas reales con las de exportación para detectar cambios en cualquiera de los listados.
