# Contraste Kanban/EDT y nueva entrega

Revisión: 17-10-2026. Basada en las dos imágenes aportadas, el prototipo Figma y el código local. No se modificó Trello.

## Ajustes del tablero

| Tarjeta o paquete | Estado que refleja el código |
| --- | --- |
| Estructura Prisma + MySQL | Esquema y migración hechos; mantener la ingesta MySQL real en proceso hasta aplicar y probar la migración. |
| PWA, SW, descargas y visor | Implementados; el usuario probó offline. Conservar pruebas de instalación, cuatro targets, teléfonos y terreno como aceptación pendiente. |
| Caché inmutable R2 | CacheFirst funciona; `pez.glb` y `target1.mind` todavía no tienen versión/hash en la URL. Separar la caché ya hecha de la publicación/versionado inmutable pendiente. |
| Telemetría y sincronización | Cola y API implementadas y probadas; falta confirmación con MySQL real. No existe todavía medición de permanencia. |
| Pasaporte digital e insignias | Dividir: pasaporte básico hecho; trivias, validación, retroalimentación, insignias y reglas de avance pendientes. |
| Autenticación administrativa | Implementada en esta entrega para una cuenta compartida. Falta configurar secretos y probar en Coolify. No equivale a gestión de múltiples cuentas. |
| Anonimización avanzada | Mantener en proceso: formulario y minimización implementados; agregación, grupos pequeños, retención justificada y registros de infraestructura pendientes. |
| CMS, dashboard y validación en terreno | Pendientes. El acceso administrativo no incluye aún editor ni estadísticas. |

Conviene añadir una columna **Por validar**, o una lista de aceptación en cada tarjeta. “Hecho en código” y “aceptado en el despliegue” no son equivalentes.

## EDT

Las siete ramas cubren la dirección del proyecto. Puede conservarse la estructura: tratarlas como paquetes de trabajo y mantener los sprints/calendario en Trello. Añadir a cada tarea un entregable verificable.

- Sprint 1: formulario opcional incorporado ahora; queda revisar entrada por QR y datos institucionales.
- Sprint 3: mantener creación de targets imprimibles y optimización de los cuatro modelos; compartir el pez es una prueba temporal.
- Sprint 4: añadir criterio de aceptación de reenvío/idempotencia en MySQL. La permanencia sigue pendiente y debe medirse sin crear un seguimiento identificable.
- Sprint 5: el estado actual no cubre desafíos, insignias ni reglas de avance.
- Sprint 6: distinguir esta contraseña administrativa de futuras cuentas/roles. Mantener respaldos y recuperación como tareas explícitas.
- Sprint 7: “Asociar recursos multimedia publicados a las estaciones” está duplicado con Sprint 6. Sustituir por **Validar integridad, versión y disponibilidad offline de recursos publicados**. Incluir evidencia de pruebas, correcciones y aceptación final.

## Figma

Se revisó [el prototipo publicado](https://create-snack-44573503.figma.site). Se aprovecharon el carácter opcional del formulario y sus comunas (Santa Bárbara, Quilaco, Los Ángeles, Alto Biobío y otra). Se conserva Nuxt UI y la estructura existente.

Las edades de Figma no coinciden con Prisma; prevalecen los rangos existentes del esquema. Se cambió “Personaliza tu experiencia” por una finalidad estadística real. La instalación sigue siendo opcional. No se copiaron promesas de anonimato total, recuperación por correo ni “recordarme”: esta fase usa una contraseña institucional y sesiones de una hora.

## Configurar administrador

Sin dependencias nuevas: sesiones selladas de Nitro/H3 y scrypt de Node. Ejecutar desde el proyecto completo, en terminal interactivo:

```sh
pnpm admin:hash
```

Pide dos veces la contraseña sin mostrarla. Copiar los valores generados **ADMIN_PASSWORD_HASH** y **ADMIN_SESSION_SECRET** a variables de ejecución de Coolify, junto a `APP_ORIGIN=https://web2.ambidiestro.dev`. No pegarlos en el chat ni en Git. Reconstruir/desplegar y abrir `/admin/login`. El comando no está disponible dentro de la imagen final, que solo contiene `.output`.

La cookie de producción usa prefijo `__Host-`, HttpOnly, Secure, SameSite=Strict y Path=/; no se guarda token administrativo en localStorage. Solo desarrollo con `pnpm dev` usa cookie sin Secure. La API exige Origin correcto en operaciones que cambian estado; no confía en Host/X-Forwarded-Host para decidir ese origen.

`/api/admin` y `/api/admin/**` requieren sesión en Nitro. La protección de páginas del cliente solo mejora la navegación. Sesiones y contador de intentos viven en memoria de **una instancia**: reiniciar/reconstruir cierra sesiones; logout revoca incluso una cookie copiada. Rotar contraseña o secreto invalida accesos anteriores. Antes de usar varias réplicas, trasladar sesiones/límites a un almacenamiento compartido. Hay un límite global de 10 intentos/15 minutos y una sola verificación de contraseña concurrente; añadir protección en el proxy para exposición pública sostenida.

Referencias: [sesiones H3](https://h3.dev/examples/handle-session), [almacenamiento de contraseñas OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).

## Formulario y demografía

`/datos` es accesible desde la portada y se puede omitir. No solicita edad exacta ni texto libre. El borrador se guarda solo al pulsar Guardar borrador, fuera del pasaporte, y se elimina tras envío confirmado o por petición del usuario. El consentimiento visual no se guarda como vínculo individual ni constituye por sí solo un expediente jurídico de consentimiento.

`POST /api/telemetry/demografia` recibe exactamente `{ rangoEdad, sexo, comuna }`. Rechaza UUID, deviceId, eventId, fecha y campos extra. El servidor asigna el día de `America/Santiago` a la columna MySQL `DATE`, sin hora. No crea relaciones con pasaporte/telemetría ni devuelve el id interno. El cliente envía con `credentials: omit`.

La demografía no comparte la cola de eventos con UUID. Sin identificador de deduplicación no se garantiza entrega exactamente una vez: el borrador offline se envía explícitamente al recuperar conexión y no se reintenta automáticamente tras una confirmación perdida. La telemetría de estaciones mantiene su sincronización automática. El indicador local de respuesta enviada es orientativo; no impide duplicados entre dispositivos o al borrar datos.

## Límites de privacidad

La entidad y el correo son los facilitados por el usuario; verificar su autorización y que el buzón funcione antes de la recogida pública. Se reflejó la conservación sin plazo y no se programaron borrados.

Eliminar UUID y hora reduce vínculos, pero combinaciones raras y registros de infraestructura pueden permitir identificación. No se certifica anonimización irreversible ni cumplimiento pleno. La ley exige medidas acreditables y contempla condiciones para conservación estadística indeterminada; esta finalidad no basta por sí sola. Antes del uso real, revisar base jurídica, menores, contacto, retención y acceso a registros; el dashboard debe agregar y proteger grupos pequeños. [Ley 21.719, artículos 2, 3 y 16 quáter/quinquies](https://www.bcn.cl/leychile/navegar?idNorma=1209272).

## Verificación

- 34 pruebas unitarias aprobadas, ESLint y tipos correctos (permanece aviso del plugin vue-router de la instalación).
- Build de producción correcto. Prueba HTTP aislada con secretos efímeros: cookies/401, origen cruzado, cierre de sesión y replay, límites, cuerpo grande y rechazo de campos demográficos extra.
- Navegador: formulario visible, borrador conservado al recargar, borrado local y redirección de `/admin` sin sesión. No se enviaron datos demográficos reales.
- Pendiente: conexión y escritura MySQL, secretos reales, revisión institucional y aceptación en Coolify/teléfonos.

Para repetir la prueba de servidor tras compilar: `node tests/server/http-smoke.mjs`. Arranca una instancia temporal, sin DATABASE_URL, y la cierra al terminar.
