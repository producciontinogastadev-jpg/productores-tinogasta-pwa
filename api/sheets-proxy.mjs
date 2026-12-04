const ALLOWED_TRAMITES = new Set(['ALTA', 'ACTUALIZACION', 'BAJA', 'RESTAURACION']);
const MAX_BODY_LENGTH = 100_000;

function jsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
}

function getConfiguration() {
  const apiKey = process.env.FIREBASE_API_KEY;
  const projectId = process.env.FIREBASE_PROJECT_ID;
  const webhookUrl = process.env.SHEETS_WEBHOOK_URL;

  if (!apiKey || !projectId || !webhookUrl) {
    throw new Error('Faltan variables de entorno de la función.');
  }

  const parsedWebhookUrl = new URL(webhookUrl);
  if (
    parsedWebhookUrl.protocol !== 'https:' ||
    parsedWebhookUrl.hostname !== 'script.google.com' ||
    !parsedWebhookUrl.pathname.startsWith('/macros/s/') ||
    !parsedWebhookUrl.pathname.endsWith('/exec')
  ) {
    throw new Error('La URL de Apps Script no tiene el formato esperado.');
  }

  return { apiKey, projectId, webhookUrl: parsedWebhookUrl };
}

async function authenticate(request, { apiKey, projectId }) {
  const authorization = request.headers.get('authorization') || '';
  const tokenMatch = /^Bearer\s+(.+)$/i.exec(authorization);
  if (!tokenMatch) {
    return { error: 'Se requiere una sesión de Firebase.', status: 401 };
  }

  const idToken = tokenMatch[1].trim();
  const identityResponse = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Referer: new URL(request.url).origin,
      },
      body: JSON.stringify({ idToken }),
    }
  );

  if (!identityResponse.ok) {
    return {
      error: identityResponse.status >= 500
        ? 'No se pudo verificar la sesión con Firebase.'
        : 'La sesión de Firebase no es válida o expiró.',
      status: identityResponse.status >= 500 ? 502 : 401,
    };
  }

  const identity = await identityResponse.json();
  const uid = identity.users?.[0]?.localId;
  if (!uid) {
    return { error: 'Firebase no devolvió un usuario válido para la sesión.', status: 401 };
  }

  const profileUrl = new URL(
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/usuarios/${encodeURIComponent(uid)}`
  );
  const profileResponse = await fetch(profileUrl, {
    headers: { Authorization: `Bearer ${idToken}` },
  });

  if (!profileResponse.ok) {
    return {
      error: profileResponse.status >= 500
        ? 'No se pudo verificar el perfil en Firestore.'
        : 'La cuenta no tiene un perfil de Firestore accesible.',
      status: profileResponse.status >= 500 ? 502 : 403,
    };
  }

  const profile = await profileResponse.json();
  const fields = profile.fields || {};
  const rol = fields.rol?.stringValue;
  const activo = fields.activo?.booleanValue === true;

  if (!activo || !['AGENTE', 'ADMINISTRADOR'].includes(rol)) {
    return { error: 'El perfil de Firebase está inactivo o no tiene un rol permitido.', status: 403 };
  }

  return { uid, rol };
}

function buildGetUrl(requestUrl, webhookUrl) {
  const incoming = new URL(requestUrl);
  const action = incoming.searchParams.get('action') || '';
  const upstream = new URL(webhookUrl);

  if (action === 'buscar') {
    const query = (incoming.searchParams.get('q') || '').trim();
    if (query.length < 2 || query.length > 100) {
      return { error: 'La búsqueda debe tener entre 2 y 100 caracteres.', status: 400 };
    }

    const requestedLimit = Number(incoming.searchParams.get('limit')) || 20;
    upstream.searchParams.set('action', 'buscar');
    upstream.searchParams.set('q', query);
    upstream.searchParams.set('limit', String(Math.min(Math.max(requestedLimit, 1), 50)));
    return { url: upstream };
  }

  if (action === 'detalle') {
    const allowedParameters = ['dni', 'nroRegistro', 'apellidoNombre'];
    const hasLookupValue = allowedParameters.some((key) => (incoming.searchParams.get(key) || '').trim());
    if (!hasLookupValue) {
      return { error: 'Indicá DNI, número de registro o nombre para consultar.', status: 400 };
    }

    upstream.searchParams.set('action', 'detalle');
    allowedParameters.forEach((key) => {
      const value = incoming.searchParams.get(key);
      if (value) upstream.searchParams.set(key, value.slice(0, 100));
    });
    return { url: upstream };
  }

  return { error: 'La acción GET no está permitida.', status: 400 };
}

async function readUpstreamJson(response) {
  try {
    return await response.json();
  } catch {
    throw new Error('Apps Script devolvió una respuesta que no es JSON.');
  }
}

export async function handleSheetsProxy(request) {
  if (process.env.ENABLE_SHEETS_PROXY !== 'true') {
    return jsonResponse(404, {
      success: false,
      error: 'La integración con Sheets no está habilitada para este piloto.',
    });
  }

  let configuration;
  try {
    configuration = getConfiguration();
  } catch (error) {
    return jsonResponse(500, {
      success: false,
      error: error instanceof Error ? error.message : 'Configuración incompleta de la función.',
    });
  }

  if (!['GET', 'POST'].includes(request.method)) {
    return jsonResponse(405, { success: false, error: 'Método no permitido.' });
  }

  try {
    const identity = await authenticate(request, configuration);
    if (identity.error) {
      return jsonResponse(identity.status, { success: false, error: identity.error });
    }

    if (request.method === 'GET' && identity.rol !== 'ADMINISTRADOR') {
      return jsonResponse(403, {
        success: false,
        error: 'Solo el perfil administrador puede consultar directamente Google Sheets.',
      });
    }

    if (request.method === 'POST' && identity.rol !== 'ADMINISTRADOR') {
      return jsonResponse(403, {
        success: false,
        error: 'Solo el perfil administrador puede escribir en Google Sheets.',
      });
    }

    let upstreamUrl = configuration.webhookUrl;
    const upstreamOptions = { redirect: 'follow' };

    if (request.method === 'GET') {
      const getRequest = buildGetUrl(request.url, configuration.webhookUrl);
      if (getRequest.error) {
        return jsonResponse(getRequest.status, { success: false, error: getRequest.error });
      }
      upstreamUrl = getRequest.url;
      upstreamOptions.method = 'GET';
    } else {
      const contentLength = Number(request.headers.get('content-length')) || 0;
      if (contentLength > MAX_BODY_LENGTH) {
        return jsonResponse(413, { success: false, error: 'El registro supera el tamaño permitido.' });
      }

      const body = await request.text();
      if (body.length > MAX_BODY_LENGTH) {
        return jsonResponse(413, { success: false, error: 'El registro supera el tamaño permitido.' });
      }

      let payload;
      try {
        payload = JSON.parse(body);
      } catch {
        return jsonResponse(400, { success: false, error: 'El contenido del registro no es JSON válido.' });
      }

      if (
        !payload ||
        typeof payload !== 'object' ||
        typeof payload.id !== 'string' ||
        !payload.id.trim() ||
        !ALLOWED_TRAMITES.has(payload.tipoTramite)
      ) {
        return jsonResponse(400, { success: false, error: 'El registro no tiene un ID o trámite válido.' });
      }

      upstreamOptions.method = 'POST';
      upstreamOptions.headers = { 'Content-Type': 'text/plain;charset=utf-8' };
      upstreamOptions.body = JSON.stringify(payload);
    }

    const upstreamResponse = await fetch(upstreamUrl, upstreamOptions);
    const data = await readUpstreamJson(upstreamResponse);
    if (!upstreamResponse.ok || data.success !== true) {
      return jsonResponse(502, {
        success: false,
        error: data.mensaje || `Apps Script respondió con HTTP ${upstreamResponse.status}.`,
      });
    }

    return jsonResponse(200, data);
  } catch {
    return jsonResponse(502, {
      success: false,
      error: 'No se pudo confirmar la respuesta de Apps Script. Verificá Sheets antes de reintentar la escritura.',
    });
  }
}

export default handleSheetsProxy;
