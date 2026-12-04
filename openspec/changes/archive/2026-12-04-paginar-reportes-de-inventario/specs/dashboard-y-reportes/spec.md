# Spec Delta

## MODIFIED Requirements

### Requirement: Exportación coherente

El sistema SHALL exportar los resultados filtrados y autorizados del reporte según el mismo orden de la vista, reutilizando las reglas de `corregir-filtros-y-exportacion`. La descarga SHALL comenzar en la primera coincidencia y aplicar el límite de exportación independientemente de la página abierta. Los formatos admitidos SHALL seguir las capacidades aprobadas de exportación. Los importes monetarios, si se incorporan, SHALL expresarse en céntimos.

#### Scenario: Exportar reporte filtrado

- **WHEN** un usuario autorizado exporta un reporte con filtros activos desde cualquier página
- **THEN** el archivo SHALL contener los mismos registros filtrados y autorizados de la empresa activa en su orden de consulta, hasta el límite informado junto al enlace

#### Scenario: Intento de exportación cruzada

- **WHEN** una petición de exportación incluye un filtro de otra empresa
- **THEN** el servidor SHALL impedir que el archivo contenga datos ajenos

#### Scenario: Descargar desde el reporte

- **WHEN** se muestra un reporte y el usuario activa el enlace de exportación
- **THEN** el navegador SHALL solicitar el CSV solo al activar el enlace y la página del reporte SHALL seguir abierta

## ADDED Requirements

### Requirement: Paginación de reportes de inventario

La vista SHALL consultar hasta 25 filas por página y una adicional para determinar si existe otra página. La persona SHALL poder llegar a todas las coincidencias, aun si el CSV está truncado.

#### Scenario: Avanzar con filtros aplicados

- **WHEN** una persona avanza o vuelve en el reporte
- **THEN** la vista muestra el tramo correspondiente del mismo orden y conserva el tipo y los filtros en la URL

#### Scenario: Ajustar filtros o abrir una página agotada

- **WHEN** se aplican o limpian filtros desde otra página, o se solicita una página fuera del resultado actual
- **THEN** la aplicación de filtros abre la primera página. Una página agotada indica el estado y ofrece volver a los resultados iniciales

#### Scenario: Consultar una tabla más ancha que la pantalla

- **WHEN** la tabla del reporte ocupa más ancho que el contenido visible
- **THEN** la región de resultados SHALL permitir desplazar las columnas con teclado y mostrar una indicación junto a la tabla en pantallas angostas
