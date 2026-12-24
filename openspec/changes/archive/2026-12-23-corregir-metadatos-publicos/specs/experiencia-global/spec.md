## ADDED Requirements

### Requirement: Metadatos públicos del sitio

El sitio SHALL servir `robots.txt`, `sitemap.xml` y `manifest.webmanifest` sin exigir sesión, y sus metadatos SHALL usar el origen público desplegado. La imagen para redes SHALL medir lo que declara y MUST NOT mostrar datos personales.

#### Scenario: Un buscador consulta los metadatos

- **WHEN** un cliente sin sesión solicita `robots.txt`, `sitemap.xml` o `manifest.webmanifest`
- **THEN** recibe el documento con su tipo de contenido, sin redirección al inicio de sesión

#### Scenario: Compartir la portada

- **WHEN** una red social lee los metadatos de la portada
- **THEN** la URL canónica y la imagen apuntan al origen desplegado y la imagen coincide con las dimensiones declaradas

#### Scenario: Ruta protegida sin sesión

- **WHEN** un cliente sin sesión solicita una ruta del panel
- **THEN** el proxy conserva la redirección al inicio de sesión

#### Scenario: Incrustar Inventra en otro sitio

- **WHEN** otro origen intenta mostrar una página de Inventra dentro de un marco
- **THEN** la respuesta indica al navegador que lo impida
