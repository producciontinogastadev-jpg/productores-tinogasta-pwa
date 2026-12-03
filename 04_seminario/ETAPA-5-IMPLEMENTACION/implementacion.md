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
