# Desplegar y probar el primer recorrido

La PWA y el futuro servidor/API se publican juntos en **https://web1.ambidiestro.dev**. R2 continúa en **https://assets.ambidiestro.dev**. El procesamiento de cámara ocurre en el teléfono, no en la máquina virtual.

## Antes de probar

Comprobación del 16-10-2026: `/ar/pez.glb` responde 200, pesa 5.822.328 bytes y pasó la validación de GLB autocontenido. **`/ar/target1.mind` a `/ar/target4.mind` responden 404.** Subir esos cuatro archivos y conservar las imágenes físicas con las que se compilaron. Un archivo `.mind` por estación, con un solo target. El mismo pez sirve provisionalmente para las cuatro.

La respuesta HEAD del modelo permite el origen `https://web1.ambidiestro.dev`. Falta comprobar el flujo de descarga desde el navegador publicado. Para probar localmente se debe permitir también `http://localhost:3000` en CORS de R2.

## Coolify

1. Conectar el repositorio del proyecto a una aplicación de Coolify. Si aún no existe un repositorio remoto, crearlo y subir el código, incluyendo `pnpm-lock.yaml` y `pnpm-workspace.yaml`. No subir `.env`, `node_modules` ni `.output`.
2. Configurar los siguientes valores y desplegar:

| Campo | Valor |
| --- | --- |
| Build Pack / estrategia | Nixpacks |
| Tipo | Web application / Dynamic (servidor Node) |
| Base Directory | `/` |
| Node | `24` (`NIXPACKS_NODE_VERSION=24`, disponible durante build) |
| Gestor | pnpm `12.11.2`, según `package.json` |
| Install Command | `pnpm install --frozen-lockfile` |
| Build Command | `pnpm build` |
| Start Command | `node .output/server/index.mjs` |
| Puerto interno / Ports Exposes | `3000` |
| Dominio | `https://web1.ambidiestro.dev` |
| Variables de ejecución | `NITRO_HOST=0.0.0.0`, `NITRO_PORT=3000`, `NODE_ENV=production` |

Si Nixpacks no prepara esa versión de pnpm, usar como instalación `npm install -g pnpm@12.11.2 && pnpm install --frozen-lockfile`.

3. El DNS debe llevar al proxy de Coolify; HTTPS debe tener certificado válido. Si la VM está en una red doméstica, debe existir una ruta pública hacia el proxy (por ejemplo, puertos 80/443 dirigidos a la VM). El puerto 3000 es interno; Coolify publica HTTPS mediante su proxy.
4. Abrir el dominio y entrar en Descargas. Esta fase no utiliza MySQL ni necesita credenciales de BD. La caché offline vive en cada navegador/teléfono, no en un volumen de la VM.

Los nombres de los campos pueden variar según la versión de Coolify. Referencias: [despliegue con Nixpacks](https://coolify.io/docs/applications/builds/nixpacks/deploy), [servidor Node de Nitro](https://nitro.build/deploy/runtimes/node).

## Prueba en teléfono

1. Con Wi-Fi/datos, abrir `https://web1.ambidiestro.dev/descargas` y pulsar **Preparar todo el recorrido**.
2. Esperar **Todo listo**: se comprueban el precache de la aplicación, ambos motores y los cinco archivos únicos de R2 (pez compartido + cuatro targets). Un 404, descarga parcial o falta de espacio no debe habilitar el botón de inicio.
3. Abrir una estación, pulsar **Iniciar cámara** y permitirla. Apuntar al target correspondiente. Repetir las cuatro estaciones y comprobar **Salir**, **Reiniciar** y ocultar la pestaña: la cámara debe apagarse.
4. Cerrar la pestaña, activar modo avión y desactivar también Wi-Fi. Reabrir la misma URL en el mismo navegador/perfil. Deben funcionar portada, Descargas y las cuatro estaciones con sus archivos ya guardados.
5. En otro dispositivo o tras borrar los datos del sitio, abrir una estación con conexión sin descargarla: debe dirigir a Descargas. Una primera visita completamente sin conexión no puede cargar una aplicación que nunca fue guardada.
6. En DevTools de escritorio: Application → Service Workers debe mostrar el worker activo; Cache Storage debe contener `angostura-assets-v1`, `angostura-ar-runtime-v1` y el precache de Workbox. Borrar solo un `.mind` de la caché debe bloquear esa estación al volver a comprobarla.

No usar navegación privada para la prueba de persistencia. El navegador puede desalojar cachés; el permiso de almacenamiento persistente es una solicitud, no una garantía.

Los iconos de instalación siguen pendientes: esta prueba se realiza en el navegador. No confundir aprobar el recorrido offline con haber validado la instalación PWA en Android/iOS.

## Prueba en el PC

```sh
pnpm build
pnpm start
```

Abrir `http://localhost:3000`. `pnpm dev` sirve para trabajar en la interfaz; esta configuración no activa el SW en desarrollo. En un teléfono, una IP local con HTTP no sustituye el dominio HTTPS para usar la cámara.

Tras desplegar una versión nueva, cerrar todas las pestañas de la PWA y reabrir con conexión para permitir que se active el nuevo SW. Al cambiar el pez o un target, publicar una URL nueva y actualizar `app/data/estaciones.ts`; sobrescribir la misma URL conserva la copia antigua por CacheFirst.
