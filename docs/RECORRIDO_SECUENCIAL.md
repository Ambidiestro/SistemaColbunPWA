# Recorrido secuencial

Entrega: 18-10-2026. Sin dependencias, variables ni migraciones nuevas.

- Antes de completar el recorrido, solo se permite entrar a la primera estación sin insignia, en orden 1 → 2 → 3 → 4. Incluso las anteriores quedan bloqueadas hasta completar las cuatro, según la regla solicitada.
- Escanear o contestar incorrectamente no desbloquea la siguiente. La insignia otorgada al acertar es la evidencia de finalización.
- Con las cuatro insignias se habilitan todas las estaciones. Reiniciar el pasaporte vuelve a dejar disponible únicamente la 1 y conserva la cola pendiente de telemetría.
- Las insignias obtenidas antes de esta entrega se conservan. Si existen huecos por el recorrido anterior, se pide la primera estación pendiente. Cambiar nombre, modelo o versión no retira insignias ya obtenidas.

## Integración

`shared/progreso.ts` concentra la regla. `app/middleware/progreso.global.ts` espera la lectura de IndexedDB antes de permitir la navegación a una estación; si falta progreso o no puede leerlo, redirige a `/pasaporte` con aviso. No requiere conexión y no interviene en las rutas administrativas.

Portada: las estaciones bloqueadas tienen opacidad reducida, `disabled` y ningún enlace de navegación. Descargas y Pasaporte apuntan a la siguiente pendiente. El desafío permite continuar a la siguiente al acertar; volver al visor de una estación completada queda disponible cuando se ha obtenido la navegación libre.

Las escrituras de visita y nuevas respuestas también comprueban la secuencia dentro de la transacción IndexedDB; una pestaña con progreso desactualizado no puede registrar una nueva estación fuera de orden. Es una regla local de la experiencia educativa, coherente con el pasaporte sin cuenta.

## Aceptación tras desplegar

1. Actualizar la PWA con conexión fuera del visor y preparar las descargas. Con un pasaporte nuevo, comprobar que solo la estación 1 está disponible.
2. Abrir directamente `/estacion/3`, también con parámetros o `/estacion/%33`: debe volver al pasaporte con aviso.
3. Escanear la estación 1 y responder mal: la 2 sigue bloqueada. Acertar: ahora solo se permite la 2.
4. Cerrar y volver a abrir sin conexión: debe conservar la siguiente pendiente. Completar 2, 3 y 4; comprobar entrada libre en orden 4, 1, 3, 2.
5. Reiniciar voluntariamente el pasaporte y comprobar que vuelve al inicio. Esta acción borra el progreso local; realizarla solo con el pasaporte de pruebas.

Verificación automatizada: 48 pruebas aprobadas, incluidas progresión completa, insignias antiguas con huecos, rechazo de saltos sin crear eventos, persistencia, reinicio y transacciones. La nueva regla debe repetirse con targets reales en el celular después de desplegar.

Build, ESLint y tipos aprobados (persiste el aviso conocido del plugin Vue Router). En navegador: solo estación 1 activa, botones 2–4 deshabilitados, redirección desde `/estacion/3` y `/estacion/%33?prueba=1`. Se repitió la redirección con el servidor local apagado y la PWA previamente guardada; no requiere API para decidir el acceso. No se utilizó la cámara ni se modificó MySQL.

![Bloqueo verificado sin conexión al servidor local](./evidencias/bloqueo-secuencial.png)
