# Puesta en marcha del piloto — viernes 4 de diciembre de 2026

## Objetivo del día

Preparar una demostración funcional del flujo VID con datos ficticios y, si se configura Firebase, comprobar autenticación con perfiles de prueba. No migrar el padrón ni habilitar el uso con productores reales. Este checklist es una guía de trabajo: ningún punto se considera completado hasta registrar el resultado real.

**Fuera del objetivo de esta jornada:** terminar o entregar las etapas de Seminario. El usuario decidió retomarlas más adelante.

## Alcance vigente para la demostración — 2026-12-03

- El recorrido a demostrar usa Firebase para guardar las solicitudes y el padrón ficticio; la Oficina exporta a `.xlsx` solo los registros confirmados y activos.
- No realizar POST, búsqueda ni confirmación en Google Sheets durante esta demostración. La PWA no invoca Sheets y el proxy queda apagado salvo `ENABLE_SHEETS_PROXY=true`.
- Las pruebas previas de Apps Script se conservan como evidencia técnica de conectividad/capacidad. La integración con la planilla se retomará al completar la PWA y validar los datos de extremo a extremo.
- El build y las pruebas locales no demuestran que Firebase remoto esté operativo: verificar login/reglas/guardado desde la PWA; no presentar como hechos los puntos que sigan pendientes.

## Alcance actualizado — 2026-12-03

- La demostración puede mostrar carga, revisión, búsqueda/actualización ficticia y aprobación local. Esto no equivale a sincronización remota con Firebase.
- Se autorizó una escritura ficticia al Webhook. La PWA informó éxito y fila 3710, pero la lectura posterior `action=buscar` devolvió el estado general del Webhook. El usuario encontró luego la fila física 3710 (Nº de Registro 3705), identificada como ficticia. No repetir esa operación; aún no se confirmó si corresponde al último intento ni qué endpoint la escribió.
- En el despliegue anterior de Netlify el usuario confirmó el inicio de sesión como administrador. Al confirmar una solicitud, el navegador reportó CORS al llamar directamente a Apps Script. El POST podría haberse procesado aunque el navegador no recibiera la respuesta: verificar Sheets antes de cualquier reintento.
- Tras migrar el hosting a Vercel, se adaptó y publicó la función `/api/sheets-proxy`; Vercel reportó el deployment como exitoso. La URL de deployment abierta redirigió el manifiesto a SSO. Aún falta probar la ruta desde el dominio Production y confirmar el resultado del POST reciente. La URL directa de Apps Script continúa pública.
- El usuario encontró una fila de prueba en la posición física 3710, con Nº de Registro 3705 y datos marcados como ficticios. Esto confirma que una escritura llegó a Sheets, pero no identifica si corresponde al último intento ni si pasó por el proxy Vercel. No repetir ese envío.
- En otra confirmación, Sheets recibió el cambio en la fila 3854 y Firestore rechazó el documento del padrón por `productorExistenteId: undefined`. El fix se publicó en `e107969`; el usuario confirmó que pudo completar la confirmación después del despliegue. No volver a enviar el mismo registro.
- La última consola muestra que `/manifest.json` redirige a Vercel SSO desde una URL de deployment. Usar el dominio Production para la PWA; este problema no invalida la confirmación ya completada.
- Se observó después un HTTP 504 en `POST /api/sheets-proxy` y ejecuciones de Apps Script `doPost` de 132–186 s con resultados mixtos. Antes de reintentar una actualización, revisar el detalle de ejecución y confirmar el estado de la fila existente; el 504 no demuestra que la escritura no haya ocurrido.
- El `doPost` compartido busca actualizaciones por DNI/Nº de Registro y convierte una búsqueda sin coincidencia en alta nueva; verificar esos identificadores y la fila reportada antes de volver a probar. No se confirmó que este comportamiento haya causado la incidencia actual.
- El usuario confirmó que publicó hoy la versión actual basada en `apps-script/Code.gs` y conservó la URL. Falta probar una sola vez la solicitud pendiente y verificar la fila; ante 504, no reintentar sin revisar ejecución y hoja.
- El `503 (Offline)` procede del fallback del service worker para una petición GET sin caché; no identifica por sí mismo el resultado del POST a Sheets.
- El servidor local con escritura real habilitada fue detenido; la variable temporal no se guardó en `.env.local`.
- Los perfiles temporales de prueba ya están creados y verificados; si no se logra verificar el login desde la PWA, las reglas publicadas o la fila de Sheets, mostrar el flujo como demo y dejarlo explícito. No entregar credenciales por documentación o chat grupal.

Las tareas de migración de las secciones 2 y 5 son para una etapa futura y no deben ejecutarse para preparar esta demostración. Las comprobaciones de autenticación y publicación solo se aplican si se dispone de acceso autorizado a Firebase/Vercel.

## Estado conocido antes de ir

- El código de autenticación Email/Password, perfiles `AGENTE` / `ADMINISTRADOR` y las reglas por rol están implementados en la app versionada de la raíz del repositorio.
- El build local pasa. Email/Password está habilitado y los perfiles temporales existen. El usuario confirmó el login administrativo y Firebase inicializado en el despliegue anterior de Netlify; la configuración y el login aún deben validarse en Vercel.
- No se ha migrado el padrón definitivo a Firestore.
- El Webhook actual de Apps Script es público. Ocultar acciones en la interfaz no impide que alguien invoque directamente el endpoint.
- El usuario informó que cargó las seis variables `VITE_FIREBASE_*` y las tres variables server-side (`FIREBASE_API_KEY`, `FIREBASE_PROJECT_ID`, `SHEETS_WEBHOOK_URL`) en Vercel. No se inspeccionaron los valores ni se confirmó el despliegue; comprobar que el nuevo build las tomó. No configurar `VITE_SHEETS_WEBHOOK_URL` en Vercel.
- La raíz de Git contiene la versión versionada de la app; hay una copia distinta y no trackeada dentro de `Propuestas/Propuesta 1 - Alta y Actualizacion Controlada/`. No desplegar la copia no versionada.
- No se guardarán aquí credenciales, UID reales, datos personales, copias de la planilla ni enlaces que permitan escribir en producción.

## 1. Antes de modificar servicios o datos

- [ ] Confirmar que la persona responsable autoriza el uso de la planilla y de los datos para el piloto.
- [ ] Confirmar cuál es la planilla definitiva, quién es su propietario y quién puede restaurarla.
- [ ] Crear una copia de respaldo en el Drive autorizado y comprobar que conserva fórmulas, pestañas y permisos.
- [ ] Acordar una ventana de migración sin ediciones concurrentes, o definir cómo se capturarán los cambios hechos durante la copia.
- [ ] Confirmar acceso administrativo a Firebase Console, Vercel, Google Drive/Apps Script y al repositorio Git.
- [ ] Rotar la contraseña de la cuenta Google del proyecto si sigue pendiente por la exposición previa y activar 2FA.
- [ ] Solicitar que el repositorio pase a privado desde la cuenta propietaria si aún continúa público.
- [ ] Revisar en Vercel qué commit se publicó y confirmar que incluye la función `api/sheets-proxy.mjs` antes de hacer pruebas remotas.
- [ ] Ejecutar el build desde la raíz versionada y detenerse si falla.

## 2. Modelo de datos para una futura migración (fuera de la demo inmediata)

### Decisiones acordadas

- Sheets seguirá siendo el registro oficial. Firestore será una copia consultable del padrón aprobado y una cola separada de solicitudes.
- La búsqueda del agente debe usar la copia local descargada previamente, no consultar Sheets por cada búsqueda.
- Cada dispositivo autorizado necesita tener el padrón activo completo en IndexedDB antes de trabajar offline.
- Las ediciones manuales en Sheets continuarán; deben reconciliarse hacia Firestore.
- Si una solicitud se preparó con una copia que quedó desactualizada, Oficina debe comparar con Sheets y reconciliar antes de aceptar.

### Pendiente de confirmar antes de una migración real

- [ ] Confirmar la clave estable para cada productor y cómo tratar DNI ausente, repetido o cambiado. No usar el nombre como clave única sin validación.
- [ ] Definir el mecanismo y la frecuencia para importar cambios manuales de Sheets a Firestore, y cómo marcar la antigüedad de cada copia descargada.
- [ ] Definir cómo comparar/reconciliar una solicitud offline si hubo cambios directos en Sheets en los mismos campos.
- [ ] Definir tratamiento de fallos parciales entre Sheets y Firestore; no prometer igualdad instantánea entre dos servicios independientes.
- [ ] Confirmar el mapeo vigente leyendo la planilla definitiva. La documentación tiene referencias a A:AV mientras el modelo/campos de daño llegan a AX; verificar todas las columnas reales y no asumir el rango.
- [ ] Confirmar fila inicial de datos, encabezados, fórmulas (incluida AH) y columnas que no deben sobrescribirse.

### Reglas para la demo previa

- [ ] Usar solo datos ficticios en `demo_padron_productores`; nunca importar la copia real desprotegida para una demostración.
- [x] Mantener deshabilitada por defecto en desarrollo la escritura real a Sheets. La prueba puntual autorizada usó una variable temporal del proceso; su resultado y limitación de verificación están documentados arriba.
- [ ] No volver a habilitar escritura real hasta verificar la implementación del Webhook y localizar el registro ficticio ya enviado.
- [ ] Configurar una instancia Firebase de desarrollo autorizada antes de probar sincronización en tiempo real; no copiar valores de `.env.local` a este documento.

**No importar el padrón real hasta cerrar las decisiones pendientes y validar permisos.** La importación debe ser reanudable, idempotente, validada por lotes y ejecutarse fuera del navegador; no exponer llaves de servicio en el cliente ni guardar archivos reales en Git.

## 3. Firebase Authentication y perfiles

Primero confirmar que existe un perfil administrativo válido para evitar bloquear toda la operación al publicar reglas.

- [x] En Firebase Authentication, habilitar Email/Password.
- [x] Verificar que existen los dos usuarios temporales de prueba y sus perfiles correspondientes en Firestore; ambos perfiles tienen rol y `activo: true`.
- [ ] Crear una cuenta individual por persona autorizada; no compartir una única cuenta de agente si hay varios operadores.
- [ ] Entregar contraseñas temporales de forma privada y segura, nunca en Markdown, Git, chat de grupo o código.
- [x] Usar los UID únicamente para completar los documentos en Firebase Console; no registrarlos en este checklist.
- [x] Crear `usuarios/{uid}` desde Firebase Console con `email`, `nombre`, `rol` (`ADMINISTRADOR` o `AGENTE`) y `activo: true`; los dos perfiles temporales fueron verificados.
- [x] Confirmar que el documento del administrador existe.
- [ ] Probar el inicio de sesión administrativo antes de publicar reglas restrictivas.
- [ ] Publicar `firestore.rules` desde la raíz versionada, revisar errores y probar con Rules Playground/Emulator:
  - [ ] Sin sesión/perfil: sin lectura ni escritura del padrón.
  - [ ] Agente activo: puede leer lo requerido por la búsqueda y crear su solicitud pendiente con su UID; no puede confirmar, editar documentos existentes ni borrar.
  - [ ] Agente activo: solo puede leer sus propias solicitudes; intentar una consulta con otro UID debe ser denegado.
  - [ ] Administrador activo: puede leer y gestionar registros.
  - [ ] Perfil inactivo: sin acceso funcional.
- [ ] Abrir la PWA publicada con el usuario agente y comprobar que no existe selector de rol; repetir con el administrador.
- [ ] Cerrar sesión y comprobar que la vista vuelve al login.
- [ ] Iniciar sesión online en cada dispositivo antes de usarlo offline; comprobar cierre/reapertura y guardado local.
- [ ] Confirmar que IndexedDB persistente está disponible en los navegadores elegidos. La caché Firestore puede dejar datos del padrón en el equipo; proteger los dispositivos y evitar equipos compartidos sin controles.
- [ ] Comprobar que la copia completa del padrón llegó al dispositivo antes de salir; buscar un productor que nunca se haya consultado y repetir con modo avión.
- [ ] Registrar la fecha/estado de sincronización del padrón y no presentar una copia vieja como actual.

## 4. Proteger Apps Script antes de exponer datos reales

La autenticación de Firebase en la PWA **no protege por sí sola** el Webhook público. El cliente no debe contener un secreto compartido como sustituto de autenticación.

- [x] Adaptar el proxy a la función Vercel `api/sheets-proxy.mjs`; valida la sesión Firebase y el perfil activo, y permite operaciones con Sheets solo a `ADMINISTRADOR`.
- [x] El usuario informó que cargó en Vercel las seis variables `VITE_FIREBASE_*` y las tres variables server-side requeridas; no se registraron valores.
- [ ] Confirmar que el despliegue Production recibió esas variables y no expone el Webhook en el bundle.
- [ ] Probar lectura y escritura ficticia a través del proxy; confirmar el resultado en Sheets antes de reintentar el POST afectado por CORS.
- [ ] Revisar el código del Webhook nuevo antes de desplegarlo.
- [ ] Definir y verificar autorización del lado servidor para búsquedas/detalles del padrón y para escrituras. La autorización debe distinguir el rol administrativo, no solo comprobar que existe un usuario.
- [ ] Si el endpoint no puede validar de forma segura la identidad/rol, no publicar el acceso a la planilla real ni habilitar escritura real desde la PWA ese día; mantener una demo aislada y registrar el bloqueo.
- [ ] Crear una implementación nueva asociada solo a la planilla aprobada, con propietario y permisos confirmados.
- [ ] Desactivar la implementación anterior únicamente después de verificar la nueva y conservar el procedimiento de reversión.
- [x] El usuario informó que configuró `SHEETS_WEBHOOK_URL` como variable server-side en Vercel; no se guardó su valor en documentación.

## 5. Migración inicial Sheets → Firestore (fuera del alcance de la entrega inmediata)

No ejecutar estas tareas para preparar la demostración del viernes. Solo retomarlas si posteriormente se autoriza una migración real y se completan las decisiones de la sección 2.

- [ ] Obtener una copia de trabajo protegida de la planilla definitiva; nunca incorporarla al repositorio.
- [ ] Confirmar conteo de filas válidas, rango de columnas y fórmulas contra la hoja original.
- [ ] Probar primero con un conjunto pequeño autorizado y comprobar cada campo, las fórmulas y la clave estable.
- [ ] Ejecutar la importación por lotes con un mecanismo administrativo seguro, no desde el navegador del agente.
- [ ] Registrar el resultado técnico sin nombres, DNI, teléfonos ni otros datos personales: fecha/hora, filas leídas, creadas/actualizadas, rechazadas y errores.
- [ ] Verificar conteos y comparar una muestra en el lugar con personal autorizado.
- [ ] Confirmar que no se crearon solicitudes pendientes falsas ni filas nuevas en Sheets durante la importación.
- [ ] Probar una actualización de un productor de prueba: confirmar que apunta al mismo registro/fila y no duplica.
- [ ] Definir y comprobar reconciliación/reintento si falla la escritura a Firestore o a Sheets.

## 6. Pruebas de salida antes de considerar el sistema operativo

Usar solo un registro de prueba autorizado o datos ficticios; no modificar un productor real sin permiso explícito.

### Para la demostración inmediata

- [x] Recorrido local ficticio offline → cola local → aprobación en Oficina validado como PA-19; no demuestra Firebase.
- [x] Localizar la fila de prueba: fila física 3710, Nº de Registro 3705. No se repitió el POST.
- [ ] Determinar si esa fila corresponde al intento reciente y comprobar si hay una fila duplicada; no reenviar hasta aclararlo.
- [x] El usuario confirmó que pudo completar la confirmación tras el despliegue del fix; no se repitió el mismo envío a Sheets.
- [ ] Si no se logra probar el login desde la PWA, presentar Auth/roles como implementados y con perfiles temporales provisionados, pero todavía no validados operativamente.

- [ ] Login inválido y perfil inexistente: acceso denegado con mensaje entendible.
- [ ] Agente: carga online → aparece una sola solicitud pendiente en Oficina.
- [ ] Administrador: revisión y confirmación → fila correcta en Sheets y estado/registro confirmado en Firestore.
- [ ] Actualización: campos vacíos conservan valores previos; cambio explícito se refleja en ambos lados.
- [ ] Solicitud creada offline desde un productor del padrón: al volver la conexión aparece una sola vez en la cola y no cambia la ficha oficial antes de la aprobación.
- [ ] Cambiar una ficha ficticia directamente en Sheets, reconciliarla hacia Firestore y volver a descargarla al dispositivo.
- [ ] Probar una solicitud basada en una ficha vieja: Oficina detecta el conflicto y lo reconcilia antes de aceptar.
- [ ] Error de red: no indicar éxito falso; dejar posibilidad segura de reintento y comprobar que no duplica.
- [ ] Baja/restauración, historial y fórmula AH, si la persona responsable autoriza probar esas acciones.
- [ ] Agente intenta operación administrativa desde la interfaz y desde Firestore: ambas deben denegarse.
- [ ] Agente intenta acceder directamente al Webhook: debe denegarse para datos y escrituras si se habilita el acceso real.
- [ ] Confirmar que los datos de prueba usados se hayan retirado de los sistemas de producción de forma autorizada.

## 7. Publicación y cierre de jornada

- [x] Publicar la adaptación y comprobar que Vercel reporta el deployment como exitoso; confirmar que se prueba el dominio Production.
- [ ] Comprobar que el deployment Production tomó las variables de entorno sin copiar sus valores a esta documentación.
- [ ] Verificar el manifiesto desde el dominio Production; si continúa la redirección SSO, revisar Deployment Protection para habilitar la PWA pública.
- [ ] Verificar sitio publicado, login de cada perfil y el recorrido mínimo en el dispositivo correspondiente.
- [ ] Registrar resultados reales, fallos y acciones pendientes en `PRUEBAS_ACEPTACION.md`, `PENDIENTES.md` y la bitácora.
- [ ] No declarar finalizado el piloto si siguen abiertos fallos de acceso, duplicados, mapeo, escritura o protección del Webhook.
- [ ] Dejar las etapas de Seminario pendientes para su continuación posterior, según lo indicado por el usuario.

## Criterio de decisión

**Listo para demostrar:** recorrido local ficticio validado, build exitoso y límites de la demo explicados. La prueba de escritura en Sheets solo se considera verificada cuando se localiza la fila enviada sin crear otra.

**Listo para operar con productores reales:** requiere, como mínimo, reglas publicadas y probadas, perfiles reales provisionados, Webhook protegido, planilla autorizada y respaldada, migración/reconciliación validada, sincronización probada y credenciales entregadas por canal seguro. El build exitoso por sí solo no satisface estos criterios.
