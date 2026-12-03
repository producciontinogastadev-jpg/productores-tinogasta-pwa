# ETAPA 5 - IMPLEMENTACIÓN
Despliegue del frontend (Vercel/Netlify), publicación del Web App de Apps Script (acceso de ejecución), pruebas de integración y configuración de variables de entorno.

## Pasos
1. Publicar el Apps Script como Web App con acceso de ejecución y obtener la URL.
2. Configurar `VITE_APPS_SCRIPT_URL` y las credenciales de Firebase.
3. Build y despliegue en Vercel/Netlify.
4. Verificar la lectura/escritura real en la hoja Productores.
5. Configurar la PWA (manifest + service worker) para instalación en Android.
6. Prueba de carga offline y sincronización al reconectar.

## Avance verificado — 2026-12-03

- Email/Password está habilitado y existen dos cuentas temporales de prueba en Authentication.
- La colección `usuarios` está vacía. El formulario para agregar un perfil no llegó a abrirse, por lo que no se guardaron documentos.
- No se publicaron reglas ni se probó el flujo de autenticación desde la PWA. La etapa sigue abierta; no se considera cumplido su criterio de salida.

## Actualización posterior — perfiles temporales (2026-12-03)

- Se crearon y verificaron en Firestore los perfiles temporales `AGENTE` y `ADMINISTRADOR`, ambos con `activo: true`.
- La revisión de nombres en `.env.local` encontró solo `VITE_SHEETS_WEBHOOK_URL`; la configuración de Firebase para la PWA falta.
- Se ajustaron las reglas locales y el listener de la PWA para que el agente lea solo sus solicitudes por UID y el administrador vea toda la cola.
- No se modificaron documentos de productores ni se publicaron reglas.
- Build de producción correcto tras el cambio. La etapa sigue abierta: falta configurar la app, probar el login de ambos roles, publicar/probar reglas y validar la sincronización remota.

## Actualización — proxy inicial Netlify para Apps Script (2026-12-03)

- El usuario confirmó el inicio de sesión administrativo desde Netlify. El intento de confirmación reveló que el navegador bloquea por CORS la llamada directa a Apps Script; el resultado del POST debe verificarse en Sheets antes de reintentar.
- Se implementó una Netlify Function same-origin que valida el token Firebase y el perfil activo en Firestore; las escrituras requieren el rol `ADMINISTRADOR`. La URL del Webhook se lee desde una variable de runtime y no desde el bundle del cliente.
- Validación local: build de producción y cinco pruebas del proxy pasaron (sesión ausente, agente sin permiso de escritura ni lectura directa, escritura y búsqueda autorizadas del administrador). La interfaz también bloquea confirmaciones simultáneas.
- Pendiente: configurar las variables de runtime en Netlify, desplegar y probar el flujo remoto con datos ficticios. El endpoint de Apps Script aún puede invocarse directamente y no debe usarse con datos reales.

## Actualización — migración del proxy a Vercel (2026-12-03)

- Tras el cambio de hosting, el cliente de producción quedó dirigido a `/api/sheets-proxy` y el handler se adaptó a una función Web de Vercel en `api/sheets-proxy.mjs`.
- Las variables server-side requeridas son `FIREBASE_API_KEY`, `FIREBASE_PROJECT_ID` y `SHEETS_WEBHOOK_URL`; no se debe configurar `VITE_SHEETS_WEBHOOK_URL` en Vercel.
- El usuario informó que cargó las variables indicadas en Vercel; no se verificó su presencia en runtime ni el resultado del nuevo despliegue.
- Validación local: `npm.cmd run build`, las cinco pruebas del proxy y `git diff --check` pasaron; la URL del Webhook no aparece en el bundle de producción. GitHub reportó el deployment de Vercel como exitoso, pero la URL probada redirigió el manifiesto a SSO. Falta validar que el dominio Production tomó las variables y que `/api/sheets-proxy` responde; la etapa permanece abierta.
- El usuario encontró una fila ficticia en Sheets (fila física 3710; Nº de Registro 3705). Esto confirma la presencia de una escritura, pero no determina si corresponde al intento reciente ni si pasó por Vercel. El dominio de deployment redirigió el manifiesto a SSO; el proxy aún no está validado desde el dominio Production.
- En otra prueba, Sheets confirmó la fila 3854, pero Firestore rechazó el documento del padrón por un campo opcional con valor `undefined`. Se corrigió localmente omitiendo ese campo y el Service Worker ahora deja pasar peticiones cross-origin y `/api` sin cachearlas. Build y seis pruebas pasan; falta publicar y verificar que el reintento complete Firestore sin nuevo POST a Sheets.
- El fix se publicó en `e107969`; el usuario informó que pudo completar la confirmación. Permanece un aviso de Vercel SSO al solicitar el manifiesto desde la URL de deployment, pendiente de revisar desde el dominio Production.
