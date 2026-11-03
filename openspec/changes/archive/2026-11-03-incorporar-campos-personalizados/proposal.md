## Why

README indica que cada empresa podrá definir campos propios, con ejemplos de marca, modelo, serie y ubicación, pero no se identifica esquema ni interfaz de campos personalizados. La capacidad permitirá capturar datos de negocio adicionales respetando la propiedad de cada empresa.

## What Changes

- Permitir que administradores definan campos personalizados opcionales para productos y asignen valores de tipo texto, número, fecha o booleano.
- Validar definiciones y valores en el servidor, conservar separación por tenant y evitar que una empresa lea o modifique definiciones ajenas.
- Impedir cambiar el tipo de una definición y borrar definiciones con valores asociados, preservando esos datos.
- Fuera de alcance: etiquetas existentes, automatizaciones e informes sobre campos no acordados.

## Acceptance Criteria

- Administradores pueden definir campos opcionales para productos con tipos texto, número, fecha o booleano, y guardar valores validados en servidor.
- Las definiciones y valores se validan en servidor y no son accesibles ni modificables desde otra empresa.
- No se puede cambiar el tipo de una definición ni borrar una definición con valores asociados; los valores existentes se conservan.

## Capabilities

### New Capabilities
- `campos-personalizados`: Definición por empresa y almacenamiento validado de campos adicionales.

### Modified Capabilities
- Ninguna.

## Impact

Se prevé una capacidad de dominio y persistencia relacionada con productos y otras entidades cuya selección queda abierta. Requiere `validar-aislamiento-multiempresa`. El esquema actual tiene etiquetas y categorías, pero no se identifican definiciones/valores de campos personalizados.
