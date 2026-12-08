# NEXO MAPS — primera versión

Aplicación web adaptable construida con React, Vite y Leaflet.

## Qué incluye esta versión
- Mapa interactivo basado en OpenStreetMap (requiere Internet para cargar las teselas).
- Búsqueda de lugares mediante Nominatim.
- Geolocalización del dispositivo (requiere permiso; el GPS puede funcionar sin datos móviles).
- Selección de automóvil, caminar, bicicleta y transporte público.
- Cálculo de rutas en línea para automóvil, caminar y bicicleta mediante el servicio público OSRM.
- Instalación como aplicación web (PWA) y caché básica de la estructura de la app.

## Importante: qué todavía NO es offline
Esta versión **no descarga regiones ni guarda mapas para navegación sin Internet**. El service worker conserva parte de la estructura de la aplicación, pero no almacena paquetes de mapas ni datos de rutas. La búsqueda y el cálculo de rutas actuales necesitan conexión. El modo de transporte público está mostrado en la interfaz, pero su planificador aún no está conectado.

No debe anunciarse todavía como navegador offline terminado.

## Requisitos
- Node.js 20 o superior recomendado
- npm

## Ejecutar en desarrollo
```bash
npm install
npm run dev
```

## Comprobar compilación
```bash
npm run build
```

## Publicar en Vercel
1. Sube el contenido de esta carpeta a un repositorio GitHub.
2. En Vercel importa ese repositorio.
3. Framework: Vite. Build command: `npm run build`. Output directory: `dist`.
4. Despliega.

## Próximas etapas para lograr NEXO MAPS offline
1. Elegir proveedor y formato de paquetes cartográficos descargables por región.
2. Diseñar administrador de descargas y almacenamiento local persistente.
3. Integrar motor de rutas offline y perfiles de movilidad.
4. Añadir guía giro a giro por GPS, recálculo sin conexión y pruebas Android.
5. Integrar transporte público donde existan datos abiertos GTFS; horarios offline dependen de la fecha de descarga y la disponibilidad de cada ciudad.

## Servicios y atribución
- Mapas: © OpenStreetMap contributors.
- Búsqueda: Nominatim (servidor público; respetar sus políticas de uso).
- Rutas en línea: OSRM demo server (servicio público de demostración; no se garantiza disponibilidad para producción).

Para una aplicación pública con muchos usuarios, configura proveedores propios o servicios con capacidad y términos adecuados.
