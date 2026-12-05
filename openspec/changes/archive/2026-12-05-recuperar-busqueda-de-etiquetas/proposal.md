## Why

Una consulta fallida retira el buscador de etiquetas de las hojas de producto y categoría. Esto pierde el texto escrito y hace que el foco salga del buscador después del reintento.

## What Changes

- Mantener disponible el buscador e indicar carga o error dentro del selector.
- Conservar el texto y las etiquetas elegidas al reintentar, y devolver el foco al buscador.
- Mantener el foco en la hoja de categoría cuando se abre desde el menú de fila.

## Capabilities

### Modified Capabilities

- `etiquetas-catalogo` incorpora la recuperación de consultas en el selector compartido.

## Impact

Selector de etiquetas de las hojas de producto y categoría.
