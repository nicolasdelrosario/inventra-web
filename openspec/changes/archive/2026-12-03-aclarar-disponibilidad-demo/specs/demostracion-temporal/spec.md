## MODIFIED Requirements

### Requirement: Crear espacio ficticio independiente

El sistema MUST crear para cada sesión pública un espacio demo nuevo, con identidad aleatoria no reutilizable y datos exclusivamente sintéticos.

#### Scenario: Dos visitantes crean una demo

- **WHEN** dos visitantes inician demos concurrentemente
- **THEN** reciben espacios distintos y ninguna sesión puede consultar ni mutar el espacio de la otra

#### Scenario: Datos iniciales de demo

- **WHEN** una demo nueva queda disponible
- **THEN** contiene catálogos, campos personalizados, productos y variantes, proveedores, almacenes, lotes y ejemplos de entradas, salidas, transferencias, ajustes y órdenes de compra parciales y completas

#### Scenario: Acceso a demo desde la landing

- **WHEN** el despliegue ha configurado la cabecera de IP confiable
- **THEN** la portada ofrece un enlace a `/demo` sin requerir una cuenta

#### Scenario: Demo no disponible para la solicitud

- **WHEN** la solicitud de la página de demo no puede resolverse a una IP confiable
- **THEN** la página explica la indisponibilidad y ofrece inicio de sesión y contacto sin mostrar un botón para iniciar la demo

#### Scenario: Límite al iniciar la demo

- **WHEN** el servidor responde `429` con un tiempo de espera válido
- **THEN** la página indica cuánto esperar para volver a intentar
