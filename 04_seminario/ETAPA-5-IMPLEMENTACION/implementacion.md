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
- En una actualización posterior, el navegador recibió HTTP 504 de `/api/sheets-proxy`. La lista de Apps Script mostró cinco `doPost` de 132–186 s, dos completadas y tres fallidas; el usuario encontró una fila con ese nombre y no observó el cambio solicitado en el distrito. Falta revisar detalles de ejecución y determinar la causa; no repetir la operación hasta correlacionar escrituras y fila.
- El código `doPost` compartido usa DNI/Nº de Registro para localizar la fila y, si no la encuentra, sigue como alta; también no comprueba el resultado de `tryLock`. Son posibles causas/riesgos por verificar, no un diagnóstico confirmado.
- Se preparó `apps-script/Code.gs` como candidato: comprueba el lock, evita que una actualización sin coincidencia agregue una fila y agrupa la escritura. Cinco pruebas locales pasaron; el usuario informa que publicó hoy la versión actual y conservó la URL. Falta validar en Apps Script/Sheets.
- Se guardó el código original entregado por el usuario en `apps-script/backups/Code.gs.original-2026-12-03.txt`, separado del candidato corregido y sin desplegar.

## Actualización — discrepancia de URL del proxy (2026-12-03)

- Se confirmó en Apps Script la versión 7 del Web App y una respuesta `doGet` correcta para la hoja `REGISTRO`.
- El POST de Production a `/api/sheets-proxy` devolvió 504. La lista compartida no muestra un `doPost` actual de versión 7; las ejecuciones largas visibles pertenecen a la versión 4 y son anteriores.
- En las variables de Vercel, `SHEETS_WEBHOOK_URL` existe en Production, pero su URL apunta a un ID de implementación distinto del Web App versión 7.
- No se modificó la planilla durante esta revisión. No repetir el POST hasta cambiar la variable para que apunte al `/exec` versión 7 y redeplegar Production.
- Próximo paso: actualizar la variable sin divulgar su valor, redeplegar y comprobar la ruta del proxy antes de volver a probar una escritura.
- Posteriormente, el usuario informó que `/api/sheets-proxy` siguió respondiendo 504 en Production al probar la confirmación de un alta nueva. La lista compartida de Apps Script sigue sin mostrar un `doPost` versión 7 posterior al `doGet` de las 05:21; los `doPost` visibles son de versión 4 y anteriores. La causa inmediata del 504 sigue sin aislarse; comprobar la URL efectiva y los logs de la función Vercel antes de otro POST.

## Actualización — rechazo de campo opcional en Firestore (2026-12-03)

- Al probar un alta nueva desde Production, Firestore rechazó `setDoc()` porque el objeto incluía `productorExistenteId: undefined` en `registros_productores`.
- El formulario ahora omite ese campo cuando no se seleccionó un productor existente. `fsGuardarRegistro()` también lo omite al escribir, para permitir que un registro que ya quedó guardado localmente se sincronice tras el despliegue.
- `npm.cmd run build` pasó. La corrección aún no está desplegada ni validada en Firebase; no crear otro registro para probar. Tras desplegar, sincronizar el mismo registro local.

## Primer entregable Firebase + Excel — 2026-12-03

- La aprobación de Oficina guarda en una operación atómica la solicitud confirmada y su ficha en el padrón Firestore. Las ediciones, bajas y restauraciones de registros aprobados mantienen sincronizada esa copia; los inactivos no aparecen en la búsqueda de campo.
- Se agregó exportación `.xlsx` para registros confirmados y activos. Se excluyen solicitudes pendientes e inactivas; los identificadores se escriben como texto.
- El cliente ya no importa ni llama al servicio de Sheets. La función `/api/sheets-proxy` responde 404 salvo que `ENABLE_SHEETS_PROXY=true`; el archivo Apps Script y sus pruebas se conservan como prueba técnica previa. La integración operativa se retomará cuando el formulario/PWA estén completos y pueda verificarse la integridad del mapeo.
- Verificación local: `pnpm.cmd run build` y 14 pruebas automatizadas pasaron; `git diff --check` no detectó errores. El bundle de ExcelJS se carga bajo demanda y Vite informa que ese chunk comprimido mide aproximadamente 272 KB.
- Pendiente: desplegar esta versión y verificar en Firebase remoto roles, reglas, guardado atómico, exportación desde la UI y cambios del padrón. La etapa sigue abierta.
