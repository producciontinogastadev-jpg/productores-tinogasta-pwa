import { RegistroProductorVid } from '../types';

/**
 * URL del Webhook de Google Apps Script.
 * Se define con VITE_SHEETS_WEBHOOK_URL (nombre oficial) o VITE_SHEETS_URL (compatibilidad).
 */
const SHEETS_WEBHOOK_URL =
  import.meta.env.VITE_SHEETS_WEBHOOK_URL ||
  import.meta.env.VITE_SHEETS_URL ||
  '';

export const isSheetsConfigured = Boolean(
  SHEETS_WEBHOOK_URL && SHEETS_WEBHOOK_URL.startsWith('https://script.google.com')
);

export const isSheetsLiveEnabled = isSheetsConfigured && (
  !import.meta.env.DEV || import.meta.env.VITE_ENABLE_LIVE_SHEETS_IN_DEV === 'true'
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

/**
 * Envía un registro confirmado de productor a Google Sheets a través del Webhook de Apps Script.
 * 
 * NOTA TÉCNICA: Se utiliza Content-Type 'text/plain' para evitar la solicitud previa OPTIONS (CORS preflight)
 * que Google Apps Script rechaza, y 'redirect: follow' para seguir el redirect 302 que devuelve Google.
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
    const respuesta = await fetch(SHEETS_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(registro),
      redirect: 'follow',
    });

    if (!respuesta.ok) {
      throw new Error(`Error HTTP de Google Apps Script: ${respuesta.status} ${respuesta.statusText}`);
    }

    const data = await respuesta.json();

    if (!data.success) {
      throw new Error(data.mensaje || 'Error desconocido retornado por Google Sheets');
    }

    return {
      success: true,
      fila: data.fila,
      tipoTramite: data.tipoTramite,
      mensaje: data.mensaje,
    };
  } catch (err: any) {
    console.error('Error al enviar a Google Sheets:', err);
    return {
      success: false,
      error: err.message || 'Error de conexión con Google Sheets',
    };
  }
}

/**
 * Busca productores existentes directamente en el padrón de Google Sheets.
 * Se usa para que el agente seleccione un registro ya existente y para que
 * Oficina pueda consultar cualquier productor, aunque no tenga registro en la PWA.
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
    const url = `${SHEETS_WEBHOOK_URL}?action=buscar&q=${encodeURIComponent(texto)}&limit=${limite}`;
    const respuesta = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
    });

    if (!respuesta.ok) {
      throw new Error(`Error HTTP de Google Apps Script: ${respuesta.status} ${respuesta.statusText}`);
    }

    const data = await respuesta.json();

    if (!data.success) {
      throw new Error(data.mensaje || 'Error desconocido retornado por Google Sheets');
    }

    return {
      success: true,
      productores: Array.isArray(data.productores)
        ? (data.productores as RegistroProductorVid[])
        : [],
      total: typeof data.total === 'number' ? data.total : undefined,
      mensaje: data.mensaje,
    };
  } catch (err: any) {
    console.error('Error al buscar en Google Sheets:', err);
    return {
      success: false,
      productores: [],
      error: err.message || 'Error de conexión con Google Sheets',
    };
  }
}
