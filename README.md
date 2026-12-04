# Inventra — Sistema SaaS de Gestión de Inventario

## 1. Introducción

Inventra es un sistema web tipo SaaS (Software as a Service) orientado a la gestión de inventarios para pequeñas y medianas empresas, que permite administrar productos, almacenes, movimientos, órdenes de compra y control de stock en tiempo real, con soporte para múltiples empresas dentro de una misma plataforma.

El sistema está diseñado para ser escalable, seguro y adaptable, permitiendo que cada empresa tenga sus propios datos aislados dentro del mismo sistema, implementando un modelo multi-tenant basado en base de datos compartida.

Inventra está pensado para ser utilizado por empresas comerciales, almacenes, distribuidores, tiendas, importadores y cualquier organización que requiera control preciso de su inventario.

## 2. Objetivo General

Desarrollar un sistema SaaS de gestión de inventarios multiempresa que permita controlar productos, almacenes, movimientos, órdenes de compra y alertas, garantizando integridad de datos, auditoría completa y escalabilidad para uso empresarial.

## 3. Objetivos Específicos

Implementar un sistema multiempresa con aislamiento de datos

Permitir control de stock en múltiples almacenes

Gestionar productos con variantes y lotes

Registrar movimientos con historial completo

Administrar proveedores y órdenes de compra

Generar alertas automáticas de stock mínimo

Permitir auditoría de cambios

Soportar múltiples usuarios con roles

Permitir configuración por empresa

Diseñar una interfaz moderna y responsive

## 4. Alcance del Sistema

El sistema incluirá los siguientes módulos:

* Autenticación y gestión de usuarios

* Gestión de empresas (multi-tenant)

* Configuración por empresa

* Gestión de productos

* Gestión de categorías

* Gestión de unidades de medida

* Gestión de proveedores

* Gestión de variantes de producto

* Gestión de almacenes

* Control de stock

* Control por lotes

* Movimientos de inventario

* Órdenes de compra

* Alertas y notificaciones

* Auditoría de cambios

* Consulta de adjuntos históricos

* Etiquetas y campos personalizados

* Dashboard con estadísticas

* Reportes exportables

## 5.  Arquitectura del Sistema

El sistema utiliza arquitectura cliente-servidor con base de datos relacional.

### Frontend

* React

* Next.js

* Typescript

* Tailwind CSS

* Shadcn UI

* TanStack Query

* TanStack Form

* TanStack Table

* Zod

### Backend

* Elysia

* Node.js

* Typescript

* Drizzle ORM

* PostgreSQL

* Zod

### Base de datos

* PostgreSQL

* Modelo multi-tenant con company_id

* UUID como clave primaria

## 6. Modelo Multiempresa

El sistema permite que múltiples empresas utilicen la misma plataforma.

Cada empresa tiene:

* sus usuarios

* sus productos

* sus almacenes

* sus movimientos

* sus configuraciones

Esto se logra mediante:

* company_id en todas las tablas.

* Cada consulta filtra por empresa.

* Esto garantiza aislamiento de datos.

7. Gestión de Usuarios y Roles

El sistema permite múltiples usuarios por empresa.

Roles disponibles:

* Super Admin

* Admin

* Manager

* Clerk

* Viewer

La plataforma ofrece roles predefinidos; los permisos se determinan por rol y no se configuran individualmente.

Un usuario puede pertenecer a varias empresas.

8. Gestión de Productos

El sistema permite registrar productos con:

* SKU

* Código de barras

* Categoría

* Unidad de medida

* Precio de costo

* Precio de venta

* Stock mínimo

* Stock máximo

* Imagen

También permite:

* Variantes

* Lotes

* Proveedores

* Campos personalizados

* Etiquetas

## 9. Variantes de Producto

El sistema soporta variantes estilo Shopify.

Ejemplo:

Producto: Polo

Opciones:

* Talla: S, M, L

* Color: Rojo, Azul

Se generan variantes:

* Polo S Rojo

* Polo S Azul

* Polo M Rojo

* Polo M Azul

Cada variante tiene su propio stock.

## 10. Control de Almacenes

Cada empresa puede tener múltiples almacenes.

Cada almacén tiene:

* Nombre

* Dirección

* Responsable

El stock se controla por almacén.

## 11. Control de Stock

El sistema mantiene:

* Stock por producto

* Stock por variante

* Stock por almacén

* Stock por lote

También mantiene:

* Kardex

* Historial completo de movimientos.

## 12. Control por Lotes

Permite registrar:

* Número de lote

* Fecha fabricación

* Fecha expiración

* Cantidad inicial

* Cantidad actual

Se usa para:

* FIFO

* productos perecibles

* medicamentos

* alimentos

## 13. Movimientos de Inventario

Tipos:

* Entrada

* Salida

* Transferencia

* Ajuste

Cada movimiento registra:

* usuario

* fecha

* almacén origen

* almacén destino

* producto

* lote

* cantidad

* costo

El sistema actualiza stock automáticamente.

## 14. Órdenes de Compra

Permite:

* Crear orden

* Enviar a proveedor

* Recibir productos

* Recepción parcial

* Recepción completa

Al recibir:

se actualiza el stock.

## 15. Alertas y Notificaciones

El sistema genera alertas cuando:

* stock bajo

* lote vencido

* lote por vencer

Se muestran en:

* campana de notificaciones

* dashboard

## 16. Auditoría

El sistema registra cambios en:

* productos

* movimientos

* usuarios

* empresas

Se guarda:

* usuario

* acción

* tabla

* datos

* fecha

Esto permite trazabilidad.

## 17. Archivos y Adjuntos

Permite adjuntar archivos a:

* productos

* órdenes

* movimientos

* proveedores

Ejemplo:

* imágenes

* pdf

* documentos

## 18. Campos Personalizados

Cada empresa puede crear campos propios.

Ejemplo:

* marca

* modelo

* serie

* ubicación

Esto hace el sistema flexible.

## 19. Dashboard

Mostrará:

* total productos

* total almacenes

* stock bajo

* movimientos recientes

* valor de inventario

También gráficos.

## 20. Reportes

Reportes disponibles:

* stock actual
 
* movimientos

* inventario por almacén

* inventario por categoría

* stock bajo

Exportación:

* PDF

* Excel

## 21. Seguridad

* UUID en claves

* Validación en backend

* Roles

* Filtros por empresa

* Auditoría

## Despliegue en Vercel

Inventra puede usar una sola base PostgreSQL para empresas reales y demos: cada
demo tiene un tenant aislado y sus datos vencen a las 2 horas. Para habilitar
la demo en producción, configura estas variables en el entorno Production de
Vercel:

* `TRUSTED_PROXY_IP_HEADER=x-forwarded-for` para que el límite de creación use
  la IP pública que Vercel establece y sobrescribe.
* `CRON_SECRET` con un secreto aleatorio de al menos 32 caracteres para
  autenticar la limpieza programada.

`vercel.json` programa la limpieza cada 15 minutos. Los schedules de Vercel se
aplican a Production; verifica que el cron aparezca activo después del deploy.
Las credenciales de PostgreSQL y `CRON_SECRET` deben guardarse en las variables
de entorno de Vercel, no en el repositorio.

Las cookies de sesión llevan `Secure` en producción o sobre HTTPS. Para las
pruebas locales por HTTP, `COOKIE_SECURE=false` conserva el acceso de desarrollo.

## 22. Escalabilidad

El sistema está preparado para:

* múltiples empresas

* miles de productos

* múltiples usuarios

* grandes inventarios

## 23. Público Objetivo

* Empresas pequeñas

* Empresas medianas

* Distribuidores

* Tiendas

* Importadores

* Almacenes

* Farmacias

* Ferreterías

## 24. Conclusión

Inventra es un sistema SaaS profesional de gestión de inventarios que permite controlar productos, almacenes y movimientos con precisión, ofreciendo una solución escalable, segura y adaptable para empresas que requieren control real de su stock.
