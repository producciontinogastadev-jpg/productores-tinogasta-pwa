# Pruebas de aceptación del MVP

Estas pruebas definen el mínimo que debe funcionar para considerar validado el piloto. Ejecutarlas con datos ficticios en un entorno de prueba antes de usar datos reales.

## Primer entregable Firebase + Excel — 2026-12-03

- La PWA guarda y revisa solicitudes en Firebase; Apps Script/Sheets no se invoca desde la aplicación.
- El administrador puede exportar un `.xlsx` con los registros confirmados y activos disponibles en la aplicación. Pendientes e inactivos quedan excluidos.
- El proxy de Sheets permanece deshabilitado salvo activación explícita con `ENABLE_SHEETS_PROXY=true`.
- Se conservan las pruebas y resultados previos de Apps Script como evidencia técnica; no sustituyen la validación del flujo Firebase ni habilitan una sincronización de producción.
- PA-04 y los casos PA-10 a PA-13 describen la integración futura con Sheets y no bloquean este primer entregable.

## Alcance de la entrega inmediata — 2026-12-03

- La entrega prevista es una demostración con datos ficticios; no incluye migrar el padrón ni habilitar operación con productores reales.
- Una prueba controlada en la hoja configurada recibió una respuesta de éxito de la PWA con fila informada `3710`. La lectura posterior con `action=buscar` devolvió el estado general del Webhook, no resultados de búsqueda. No es una validación de la planilla definitiva; la fila y la versión desplegada no están verificadas de forma independiente. No repetir el alta hasta resolverlo.
- La prueba de Sheets no demuestra autenticación ni sincronización con Firebase.

## Alcance fijado

- El agente inicia sesión desde un celular y solo puede cargar/enviar el formulario del rubro piloto. No puede revisar, modificar, eliminar, restaurar ni administrar registros.
- La sesión del agente permanece iniciada mientras trabaja; no debe cerrarse automáticamente durante el uso normal. La autenticación inicial requiere conexión.
- La persona administradora trabaja desde una computadora, revisa los datos recibidos y decide si los acepta para incorporarlos a la planilla.
- Los registros creados sin conexión se guardan en el celular y se sincronizan al recuperar internet.
- Los datos ausentes pueden quedar en blanco y no bloquean la carga.
- En una actualización, un campo vacío conserva el valor previo; borrar el dato requiere una acción explícita.
- Los cambios posteriores a la incorporación se reflejan en la planilla. La eliminación es lógica y puede restaurarse por la persona administradora.
- El historial mínimo registra usuario, fecha/hora, acción y campos modificados.
- No agregar pruebas/funciones de reportes, mapas, fotos, administración avanzada ni otros rubros al MVP.

## Preparación

Antes de ejecutar:

- Tener aprobado el formulario y el rubro piloto a partir del Excel.
- Tener una planilla/hoja de prueba autorizada y el mapeo de columnas acordado.
- Tener cuentas de prueba separadas para agente y administrador.
- Usar dispositivos/navegadores representativos: celular para agente y computadora para administrador.
- Preparar registros ficticios identificables para comprobar altas, cambios, bajas y duplicados.

Si un prerequisito todavía no está definido, mantener el caso como **Bloqueado por relevamiento/configuración**, no inventar campos o resultados.

## Casos de aceptación

| ID | Escenario y pasos | Resultado esperado | Estado |
|---|---|---|---|
| PA-01 | Iniciar sesión como agente desde un celular. Abrir la PWA y revisar las opciones disponibles. | La sesión queda activa durante el uso normal y el agente solo ve el formulario del rubro piloto y las acciones necesarias para cargar/enviar. No ve controles de revisión, administración, edición/eliminación de registros sincronizados ni restauración. | Perfil temporal provisionado; falta configurar Firebase en la app y probar en Firebase/dispositivo |
| PA-02 | Como agente, cargar un registro ficticio con los campos que se tengan y dejar vacíos otros campos. Guardarlo/enviarlo. | Se puede guardar sin completar los campos que están ausentes; los datos disponibles se conservan y no se muestran bloqueos por los datos en blanco. | Implementado; pendiente prueba en vivo |
| PA-03 | Enviar una carga con conexión y abrir la bandeja desde la computadora como administrador. | El registro aparece una sola vez, asociado a la identidad del agente, y queda pendiente de revisión; todavía no está incorporado a la planilla. | Perfiles provisionados y consulta por rol ajustada; faltan reglas publicadas y prueba en vivo |
| PA-04 | Como administrador, revisar un registro pendiente y aceptarlo para envío. | El registro se incorpora a la hoja y columnas acordadas. Los datos se corresponden con la carga y no se altera información o fórmulas ajenas. | Prueba ficticia controlada 2026-12-03: la PWA informó éxito y fila 3710; la lectura posterior no devolvió resultados. Verificación independiente pendiente; no repetir el POST. No valida Firebase, mapeo completo ni fórmula AH. |
| PA-05 | Como agente, navegar fuera del formulario y volver a la PWA durante el uso normal con conexión. | La sesión continúa activa y el agente no tiene que volver a iniciar sesión en cada uso normal del mismo dispositivo. | Persistencia de sesión implementada; pendiente prueba en navegador/PWA |
| PA-06 | Iniciar sesión como agente con conexión, luego activar modo avión. Cargar un registro ficticio y cerrar/reabrir la PWA antes de reconectar. | La carga queda guardada en el dispositivo y sigue disponible tras cerrar/reabrir. La PWA muestra que aún no se sincronizó; no afirma que el dato llegó a Firebase. | Implementado con IndexedDB; pendiente prueba en vivo |
| PA-07 | Con PA-06 pendiente, restaurar conexión y esperar/solicitar sincronización. | El registro llega a Firebase una sola vez y pasa a pendiente de revisión. Si se reintenta, no se duplica. | Implementado; pendiente prueba en vivo con Firebase configurado |
| PA-08 | Interrumpir la conexión durante el intento de sincronización y luego recuperarla. | El registro no se pierde; se indica que sigue pendiente y se puede reintentar sin generar duplicados. | Implementado; pendiente prueba en vivo |
| PA-09 | Como agente, intentar abrir una URL/acción administrativa, leer una solicitud de otro agente o modificar/revisar un registro sincronizado. | Solo puede leer sus propias solicitudes; la lectura de otras solicitudes y las acciones administrativas se deniegan también en las reglas. | Reglas y consulta por UID implementadas localmente; pendientes de publicar/probar. Webhook requiere protección independiente |
| PA-10 | Como administrador, editar un registro existente dejando vacío un campo que ya tiene valor; guardar. | El campo conserva el valor anterior y solo se reflejan los campos efectivamente modificados. Los cambios se propagan a la fila correcta de la planilla. | Implementado; pendiente prueba en vivo |
| PA-11 | Como administrador, borrar explícitamente un valor de campo, si esa acción está incluida en el formulario aprobado. | Se borra solamente el valor seleccionado; los demás campos permanecen iguales. La acción queda registrada. | Implementado con `camposLimpiar`; pendiente prueba en vivo |
| PA-12 | Como administrador, modificar un registro ya incorporado a la planilla. | Se actualiza el registro/fila correspondiente una sola vez; no se crea una fila duplicada ni se sobrescriben columnas ajenas. | Implementado con `filaSheets`; pendiente prueba en vivo |
| PA-13 | Como administrador, eliminar lógicamente un registro ya incorporado y luego consultar/restaurar los inactivos. | El registro queda marcado como inactivo en la PWA y la planilla; la fila/historial se conserva y solo el administrador puede restaurarlo. | Implementado con prefijo en Observaciones de Sheets; pendiente prueba en vivo |
| PA-14 | Modificar, dar de baja y restaurar un registro como administrador; consultar el historial mínimo. | Cada acción muestra el usuario responsable, fecha/hora, acción y campos modificados, sin requerir guardar valores anteriores/nuevos. | Implementado y persistido; pendiente prueba en vivo |
| PA-15 | Revisar el uso de servicios y límites antes de publicar/habilitar facturación. | El piloto puede probarse con los niveles gratuitos elegidos o se informa y obtiene aprobación antes de activar cualquier servicio pago. | Pendiente de verificación de cuotas |
| PA-16 | Con conexión, descargar el padrón completo a un dispositivo de agente; ponerlo en modo avión y buscar un productor que nunca se consultó en ese dispositivo. | Se muestra y puede seleccionarse desde la copia local, sin petición a Sheets. La PWA indica el estado/antigüedad de la copia. | Búsqueda local implementada para datos ficticios; descarga completa remota y prueba Firebase pendientes |
| PA-17 | Seleccionar un productor ficticio offline, crear una actualización y cerrar/reabrir la PWA. Reconectar y revisar en Oficina. | La solicitud se conserva localmente, sincroniza una sola vez a la cola y no reemplaza el padrón oficial antes de la aceptación. | Pendiente de prueba de punta a punta con Firebase |
| PA-18 | Cambiar directamente una ficha ficticia en Sheets; reconciliarla a Firestore; simular una solicitud offline hecha con la versión anterior. | La copia Firestore/dispositivo se actualiza mediante el proceso acordado y Oficina detecta/reconcilia el conflicto antes de aceptar. | Pendiente: definir e implementar sincronización manual Sheets→Firestore |
| PA-19 | Solo en desarrollo sin Firebase: buscar un productor ficticio offline, guardar una actualización, recuperar conexión, aprobarla desde Oficina y revisar el estado final. | La solicitud pasa de almacenamiento local a una cola local de demostración; Oficina puede aprobarla y actualizar el padrón ficticio local. La interfaz aclara que no se conectó Firebase ni se escribió en Sheets. | Validado en navegador el 2026-12-03; no sustituye PA-07 ni PA-17 |
| PA-20 | Como administrador, aprobar una solicitud ficticia y revisar la solicitud y el padrón de prueba en Firebase. | Ambos documentos quedan confirmados de forma atómica; un fallo no deja solo uno actualizado. | Implementado con `writeBatch`; pendiente prueba remota |
| PA-21 | Como administrador, exportar el archivo Excel después de confirmar registros ficticios. | Se descarga un `.xlsx` legible; incluye solo confirmados/activos, excluye pendientes e inactivos y conserva DNI/Nº de registro como texto. | Prueba automatizada del libro aprobada; falta validar la descarga desde la PWA |
| PA-22 | Dar de baja y restaurar un registro aprobado y buscar productores desde el formulario de agente. | La ficha del padrón refleja el estado en Firebase y un productor inactivo no aparece como opción para actualizar. | Implementado; pendiente prueba remota |

## Aprobación del MVP

La autenticación y las reglas añadidas el 2026-12-03 no se consideran aprobadas hasta completar PA-01, PA-03, PA-05 y PA-09 con perfiles de prueba. Las reglas de Firestore no protegen llamadas directas al Webhook de Apps Script.

El piloto se considera aceptado cuando:

1. Los casos aplicables pasan con datos ficticios.
2. No hay defectos abiertos que impliquen pérdida, duplicación, escritura en fila/columna incorrecta o acceso no autorizado.
3. La persona responsable valida el formulario del rubro y la ubicación de los datos en la planilla.
4. Se documentan resultados y defectos conocidos, sin afirmar que el sistema está libre de todo error.
5. Se aprueba el costo/uso de los servicios antes de habilitar opciones pagas o publicar el sitio.

Una demostración local ficticia puede presentarse como avance, pero no equivale a la aceptación del piloto operativo.
