# Design

## Context

El servicio acepta `available` al ordenar y la tabla usa ese mismo valor como clave de acceso. La tabla valida la ordenación guardada en la URL contra los identificadores declarados en sus columnas.

## Decisions

- Declarar `available` como identificador de la columna, siguiendo la convención de las otras columnas de stock. Conservar la clave de los enlaces y del CSV existentes.
- Usar «Transferible» como etiqueta de la columna en los controles compartidos.
