# Roadmap del piloto

Las actividades están ordenadas para no fijar el modelo de datos ni la integración antes de conocer el formulario real. Avanzar de una etapa a la siguiente al cumplir su criterio de salida.

## 0. Preparar el relevamiento

**Actividades**
- Llevar una lista de preguntas de [DECISIONES_PENDIENTES.md](./DECISIONES_PENDIENTES.md).
- Solicitar permiso para observar el proceso y consultar una copia o ejemplo de la planilla.
- Si se comparte información real, resguardarla y no copiar datos personales a documentos de desarrollo.

**Criterio de salida:** se puede observar cómo se recolecta, revisa y transcribe la información de un rubro.

## 1. Relevar el rubro y la planilla

**Actividades**
- Seleccionar un rubro para el piloto.
- Confirmar el flujo existente: agentes recolectan en campo y la persona de oficina recibe, transcribe al Excel y revisa.
- Registrar los campos que se preguntan, cuáles son obligatorios, sus formatos y opciones válidas.
- Observar el orden de carga y las reglas que aplica actualmente quien transcribe.
- Documentar la operación posterior como fuera de alcance si no afecta la captura, corrección o escritura en la planilla.
- Identificar la hoja y las columnas de destino, fórmulas, cálculos y cualquier dato que no deba sobrescribirse.
- Entender quién carga, quién revisa y quién confirma.
- Documentar el proceso con ejemplos ficticios o anonimizados.

**Criterio de salida:** hay un formulario y un destino de planilla descritos sin campos ni reglas supuestos.

## 2. Cerrar alcance y flujo

**Actividades**
- Definir qué incluye el piloto y qué se deja fuera.
- Acordar qué estados necesita un registro y quién puede cambiarlo.
- Acordar qué hacer con un dato incompleto, rechazado, corregido o repetido.
- Definir permisos del agente en celular y de la persona de oficina en computadora, incluyendo corrección, actualización y eliminación.
- Definir las opciones/acciones por usuario autenticado: solo un usuario tendrá permisos administrativos completos, incluido consultar y restaurar registros inactivos.
- El agente solo puede cargar/enviar formularios; mantener su sesión activa durante el uso normal.
- El historial del MVP incluye usuario responsable, fecha/hora, acción y campos modificados; no guardar valores anteriores/nuevos.
- Los campos vacíos no bloquean la carga; al actualizar, un campo vacío conserva el valor anterior y borrar requiere una acción explícita.
- La persona de oficina podrá mantener desde la PWA registros ya enviados, y la planilla deberá reflejar esos cambios.
- La eliminación de un registro enviado será lógica: marcarlo como inactivo/eliminado y conservar la fila y el historial.
- Definir qué debe ocurrir si la carga se interrumpe o la sincronización falla.
- Escribir criterios de aceptación medibles para el flujo completo.

**Criterio de salida:** el usuario puede describir qué sucede desde la carga hasta la aparición confirmada en Sheets.

## 3. Diseñar y construir la interfaz con datos de prueba

**Actividades**
- Crear o adaptar la aplicación React + TypeScript + Vite y el estilo acordado.
- Implementar las pantallas mínimas: inicio de sesión, carga para el agente en celular, revisión/edición para la persona de oficina en computadora y estados de sincronización.
- Permitir campos vacíos cuando la información no esté disponible; no bloquear la carga por datos faltantes salvo que se acuerde una regla concreta del Excel.
- Probar los recorridos del agente en teléfono y de la persona de oficina en escritorio.
- Usar datos ficticios; no conectar todavía Firebase ni Sheets.
- Ajustar la interfaz con quien usará el sistema antes de definir el esquema persistente.

**Criterio de salida:** el flujo visual puede recorrerse con datos de prueba y el formulario refleja el relevamiento.

## 4. Implementar la PWA y el guardado local

**Actividades**
- Configurar lo necesario para instalar y abrir la PWA.
- Guardar temporalmente los registros sin conexión en almacenamiento local persistente del navegador (evaluar IndexedDB).
- Mostrar claramente si cada registro está guardado localmente, pendiente de sincronización, sincronizado o requiere atención.
- Reintentar la sincronización al recuperar conexión, sin crear registros duplicados.
- Cuando se habilite Firebase, descargar explícitamente el padrón activo completo al almacenamiento local antes de las salidas de campo; mostrar su disponibilidad y fecha de actualización.
- Probar cierre/reapertura de la aplicación y pérdida/restauración de conectividad.

**Criterio de salida:** un registro puede cargarse sin conexión y permanece disponible en el dispositivo hasta sincronizarse.

## 5. Definir datos, crear Firebase y autenticar

**Actividades**
- Traducir los campos y estados ya aprobados a un contrato de datos.
- Crear el proyecto de Firebase con la cuenta dedicada, una vez acordado el formulario.
- Configurar el método de autenticación y los usuarios mínimos del piloto.
- Definir reglas de acceso de Firestore para limitar lectura y escritura a usuarios autorizados.
- Mantener colecciones separadas para el padrón aprobado y para las solicitudes pendientes.
- Definir una clave estable que vincule productor, fila de Sheets y solicitudes; no asumir que el DNI o número de fila es único/estable sin validarlo.
- No almacenar secretos de servidor ni credenciales de Google en la PWA.

**Criterio de salida:** una persona autorizada puede iniciar sesión y los datos aprobados se guardan en Firebase con acceso restringido.

**Avance al 2026-12-03:** login Email/Password, lectura de perfiles `usuarios/{uid}`, separación de vistas por rol y reglas de Firestore están implementados en el código versionado. Email/Password está habilitado y existen dos cuentas temporales de prueba con UID verificados. La colección `usuarios` sigue vacía: el formulario para crear documentos no llegó a abrirse y no hubo escrituras. No se considera cumplido el criterio de salida; faltan crear los perfiles, publicar y probar las reglas, y comprobar el flujo remoto con las cuentas de prueba.

**Actualización posterior del 2026-12-03:** se crearon y verificaron en Firestore los perfiles temporales `AGENTE` y `ADMINISTRADOR`, ambos activos. Las reglas locales y la consulta de la PWA se ajustaron para que el agente lea solo sus propias solicitudes y la oficina conserve acceso a toda la cola. El criterio de salida sigue pendiente: no se ha probado el login desde la PWA ni se han publicado/probado las reglas remotas.

## 6. Sincronizar la cola local con Firebase

**Actividades**
- Enviar a Firebase los registros locales pendientes cuando haya conexión y sesión válida.
- Asignar un identificador estable a cada registro y diseñar reintentos idempotentes.
- Conservar el registro local si la sincronización falla; mostrar el error de forma comprensible.
- Evitar enviar a Sheets registros que todavía no fueron revisados y confirmados.
- Usar el padrón local de IndexedDB para buscar y precargar productores durante el trabajo sin conexión.

**Criterio de salida:** los registros creados online u offline llegan una sola vez a Firebase y quedan pendientes de revisión.

## 7. Implementar revisión, confirmación y escritura en Sheets

**Actividades**
- Implementar la vista y acción de revisión conforme a los permisos acordados.
- Después de confirmar, enviar el registro a la hoja y columnas definidas.
- Tras confirmar en Sheets, actualizar la copia maestra de Firestore; si una de las escrituras falla, dejar un estado de reconciliación/reintento explícito.
- Implementar el flujo inverso necesario para las ediciones manuales en Sheets, ya que el usuario confirmó que continuarán. Definir mecanismo, frecuencia y tratamiento de conflictos antes de prometer datos siempre idénticos.
- Si una solicitud se basa en una copia vieja, comparar con la fila oficial y pedir reconciliación antes de aceptar.
- Propagar también a la hoja las modificaciones/eliminaciones posteriores realizadas desde la PWA, localizando la fila mediante un identificador estable.
- Aplicar la regla acordada de campos vacíos: conservar el valor existente; permitir borrar solo mediante una acción explícita.
- Aplicar baja lógica a registros eliminados, conservar la fila y el historial, y definir quién puede consultar o restaurar registros inactivos.
- Mostrar acciones según la cuenta autenticada; registrar usuario responsable, fecha/hora, acción y campos modificados para cada modificación, baja y restauración.
- Elegir la integración de servidor apropiada tras revisar la planilla y sus permisos (por ejemplo, Apps Script); mantener las credenciales fuera del cliente.
- Registrar el resultado del envío y permitir un reintento seguro si Sheets no responde.
- Preservar datos y fórmulas preexistentes de la planilla.

**Criterio de salida:** solo los registros confirmados se agregan en el destino correcto y los reintentos no duplican filas.

**Actualización del 2026-12-03:** el intento desde Netlify confirmó un bloqueo CORS al llamar directamente a Apps Script; el POST podría haberse procesado. El proxy se adaptó a una función Vercel en `api/sheets-proxy.mjs`, con validación de sesión Firebase y rol administrador. El usuario localizó una fila ficticia en Sheets (fila física 3710), pero no se identificó si corresponde al intento más reciente ni si la escribió el proxy. Falta probar `/api/sheets-proxy` en el dominio Production y completar el flujo sin duplicados. La etapa sigue abierta.

**Incidencia adicional (2026-12-03):** una confirmación posterior escribió en Sheets (fila 3854), pero falló la actualización del padrón Firestore por un valor `undefined` en `productorExistenteId`. Se corrigió el payload localmente y se añadió una exclusión de tráfico Firestore/API al Service Worker. Falta desplegar y comprobar el reintento sin duplicar la fila.

## 8. Probar el recorrido y corregir

**Pruebas mínimas**
- Carga online, revisión, confirmación y aparición correcta en Sheets.
- Carga offline, cierre y reapertura de la PWA, recuperación de internet y sincronización.
- Reintento por error de red y verificación de que no haya duplicados.
- Campos ausentes que no bloquean la carga y actualización parcial que preserva valores previos.
- Permisos: el agente solo carga; solo el administrador revisa/acepta, modifica, elimina lógicamente y restaura.
- Auditoría mínima de usuario, fecha/hora, acción y campos modificados.
- Comportamiento en teléfono y escritorio.
- Búsqueda offline de un productor nunca consultado previamente, después de descargar el padrón completo.
- Reconciliación de una edición manual de Sheets hacia Firestore y detección de una solicitud basada en una copia desactualizada.

El detalle ejecutable de los casos está en `PRUEBAS_ACEPTACION.md`.

**Criterio de salida:** los criterios de aceptación del piloto pasan con datos de prueba; las incidencias conocidas quedan registradas.

**Avance parcial (2026-12-03):** en esa prueba específica se recorrió en navegador el flujo de demostración local con datos ficticios, desde una actualización offline hasta su aprobación local, sin conectar Firebase ni escribir en Sheets. La prueba controlada posterior de Sheets y su resultado inconcluso se registran en la actualización de alcance al final de este documento.

## 9. Preparar el despliegue y cerrar el piloto

**Actividades**
- Configurar Vercel conectado a GitHub y revisar sus variables de entorno antes de publicar.
- Revisar variables de entorno, reglas de Firebase, permisos de Google y datos de prueba.
- Desplegar y comprobar la versión publicada con usuarios autorizados.
- Completar manual, evidencias e informe, y actualizar la bitácora.
- Evaluar qué se puede reutilizar y qué debe adaptarse antes de sumar otro rubro.

**Criterio de salida:** piloto publicado y verificado, con documentación suficiente para demostrar y mantener el producto.

## Condiciones de costo y calidad

- Implementar solo lo necesario para demostrar el flujo del piloto; postergar mejoras que no sean necesarias para su funcionamiento.
- Diseñar inicialmente con servicios que ofrezcan un nivel gratuito apropiado; revisar cuotas, cambios de planes y condiciones de uso antes de habilitar cada servicio.
- No se puede garantizar costo cero para cualquier volumen o para siempre. Registrar cualquier límite que pueda afectar el piloto y obtener aprobación antes de activar una opción con costo.
- No prometer ausencia absoluta de errores. Usar mapeo explícito de columnas, validaciones que no impidan cargas incompletas, identificadores estables, actualizaciones parciales, permisos, trazabilidad, manejo de fallos y pruebas con datos ficticios para reducir y detectar errores.

## Actualización de alcance — 2026-12-03

- La entrega inmediata es una demostración con datos ficticios; no se migrará el padrón ni se habilitará el uso con productores reales.
- La PWA completó una prueba controlada de escritura ficticia en la hoja actualmente configurada y reportó la fila 3710. La lectura posterior del Webhook no devolvió resultados de búsqueda, por lo que PA-04 queda sin verificación independiente y no debe repetirse el alta hasta resolverlo. Esto no valida la planilla definitiva.
- PA-19 valida únicamente el flujo local ficticio. Firebase remoto, las cuentas/perfiles, reglas publicadas, sincronización del padrón y protección del Webhook siguen pendientes.
- El Seminario permanece abierto y se retomará después, según la decisión del usuario.

## Primer entregable funcional — 2026-12-03

- Para el piloto inicial, Firebase/Firestore es el almacenamiento de solicitudes aprobadas y del padrón de prueba. La aprobación guarda ambos documentos con una escritura atómica.
- Oficina exporta a `.xlsx` únicamente los registros confirmados y activos que están disponibles en la aplicación; no se exportan solicitudes pendientes ni bajas lógicas.
- La PWA y el proxy no envían a Google Sheets en este alcance. El proxy requiere `ENABLE_SHEETS_PROXY=true`; sin esa activación devuelve 404. Apps Script y sus pruebas se conservan como prueba técnica previa, no como sincronización operativa de este entregable.
- La integración con Sheets queda para después de completar y validar el formulario/PWA, de modo que se compruebe el mapeo y la integridad de cada dato antes de incorporarlo a la planilla.
- Build de producción y pruebas locales pasan. La conexión remota de Firebase, el despliegue de esta versión y la verificación de roles/reglas siguen pendientes; la etapa no se declara completa.
