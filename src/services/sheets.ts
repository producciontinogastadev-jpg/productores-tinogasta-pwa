import { RegistroProductorVid } from '../types';
import { auth } from './firebase';

/**
 * La producción usa una Netlify Function para evitar CORS y mantener la URL del Webhook fuera
 * del bundle del navegador. La URL directa queda disponible solo para desarrollo local.
 */
const SHEETS_WEBHOOK_URL = import.meta.env.DEV
  ? import.meta.env.VITE_SHEETS_WEBHOOK_URL || import.meta.env.VITE_SHEETS_URL || ''
  : '';
const SHEETS_PROXY_URL = '/.netlify/functions/sheets-proxy';

export const isSheetsConfigured = Boolean(
  import.meta.env.PROD ||
  (SHEETS_WEBHOOK_URL && SHEETS_WEBHOOK_URL.startsWith('https://script.google.com'))
);

export const isSheetsLiveEnabled = import.meta.env.PROD || (
  isSheetsConfigured && import.meta.env.VITE_ENABLE_LIVE_SHEETS_IN_DEV === 'true'
);

export interface ResultadoSheets {
  success: boolean;
  fila?: number;
  tipoTramite?: 'ALTA' | 'ACTUALIZACION' | 'BAJA' | 'RESTAURACION';
  mensaje?: string;
  error?: string;
}

export interface ResultadoBusquedaSheets {
  success: boolean;
  productores: RegistroProductorVid[];
  total?: number;
  mensaje?: string;
  error?: string;
}

async function getSheetsRequestConfig(): Promise<{
  url: string;
  headers: Record<string, string>;
}> {
  if (import.meta.env.PROD) {
    const usuario = auth?.currentUser;
    if (!usuario) {
      throw new Error('Iniciá sesión para comunicarte con Google Sheets.');
    }

    return {
      url: SHEETS_PROXY_URL,
      headers: {
        Authorization: `Bearer ${await usuario.getIdToken()}`,
      },
    };
  }

  if (!SHEETS_WEBHOOK_URL) {
    throw new Error('Webhook de Google Sheets no configurado en este entorno.');
  }

  return {
    url: SHEETS_WEBHOOK_URL,
    headers: {},
  };
}

/**
 * Envía un registro confirmado de productor a Google Sheets a través del Webhook de Apps Script.
 */
export async function enviarRegistroASheets(registro: RegistroProductorVid): Promise<ResultadoSheets> {
  if (!isSheetsLiveEnabled) {
    if (import.meta.env.DEV) {
      console.warn(
        '⚠️ La escritura en Google Sheets está simulada en desarrollo para evitar modificar la planilla real.'
      );
      return {
        success: true,
        mensaje: 'Modo simulación de desarrollo: no se modificó Google Sheets.',
      };
    }

    return {
      success: false,
      error: 'Webhook de Google Sheets no configurado en este entorno.',
    };
  }

  try {
    const requestConfig = await getSheetsRequestConfig();
    const respuesta = await fetch(requestConfig.url, {
      method: 'POST',
      headers: {
        ...requestConfig.headers,
        'Content-Type': import.meta.env.PROD ? 'application/json' : 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(registro),
      redirect: 'follow',
    });

    const data = await respuesta.json();

    if (!respuesta.ok || !data.success) {
      throw new Error(
        data.error ||
          data.mensaje ||
          `Error HTTP al comunicarse con Google Sheets: ${respuesta.status} ${respuesta.statusText}`
      );
    }

    return {
      success: true,
      fila: data.fila,
      tipoTramite: data.tipoTramite,
      mensaje: data.mensaje,
    };
  } catch (err) {
    console.error('Error al enviar a Google Sheets:', err);
    return { success: false, error: err instanceof Error ? err.message : 'Error de conexión con Google Sheets' };
  }
}

/**
 * Consulta productores en Google Sheets para operaciones administrativas.
 * El agente debe usar la copia local del padrón para trabajar sin conexión.
 */
export async function buscarProductoresEnSheets(
  consulta: string,
  limite = 20
): Promise<ResultadoBusquedaSheets> {
  const texto = consulta.trim();

  if (texto.length < 2) {
    return { success: true, productores: [], total: 0 };
  }

  if (!isSheetsLiveEnabled) {
    return {
      success: false,
      productores: [],
      error: import.meta.env.DEV
        ? 'La consulta de Google Sheets está deshabilitada en desarrollo.'
        : 'Webhook de Google Sheets no configurado en este entorno.',
    };
  }

  try {
    const requestConfig = await getSheetsRequestConfig();
    const parametros = new URLSearchParams({
      action: 'buscar',
      q: texto,
      limit: String(limite),
    });
    const url = `${requestConfig.url}?${parametros.toString()}`;
    const respuesta = await fetch(url, {
      method: 'GET',
      headers: requestConfig.headers,
      redirect: 'follow',
    });

    const data = await respuesta.json();

    if (!respuesta.ok || !data.success) {
      throw new Error(
        data.error ||
          data.mensaje ||
          `Error HTTP al buscar en Google Sheets: ${respuesta.status} ${respuesta.statusText}`
      );
    }

    return {
      success: true,
      productores: Array.isArray(data.productores)
        ? (data.productores as RegistroProductorVid[])
        : [],
      total: typeof data.total === 'number' ? data.total : undefined,
      mensaje: data.mensaje,
    };
  } catch (err) {
    console.error('Error al buscar en Google Sheets:', err);
    return {
      success: false,
      productores: [],
      error: err instanceof Error ? err.message : 'Error de conexión con Google Sheets',
    };
  }
}
