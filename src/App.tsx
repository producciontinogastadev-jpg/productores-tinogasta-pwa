import React, { useState, useEffect } from 'react';
import { RegistroProductorVid, RolUsuario, EstadoRegistro } from './types';
import { MOCK_REGISTROS } from './data/mockData';
import {
  dbObtenerTodos,
  dbGuardarRegistro,
  dbGuardarMultiples,
} from './services/db';
import {
  isFirebaseConfigured,
  fsGuardarRegistro,
  fsEscucharRegistros,
} from './services/firebase';
import { enviarRegistroASheets, isSheetsConfigured } from './services/sheets';
import { Navbar } from './components/Navbar';
import { AgentForm } from './components/AgentForm';
import { AdminReview } from './components/AdminReview';
import { CloudUpload, HardDriveDownload } from 'lucide-react';

export const App: React.FC = () => {
  const [registros, setRegistros] = useState<RegistroProductorVid[]>([]);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [rol, setRol] = useState<RolUsuario>('AGENTE');
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [mensajeSincronizacion, setMensajeSincronizacion] = useState<string | null>(null);

  const usuarioAgente = 'agente.campo@tinogasta.gob.ar';
  const usuarioAdmin = 'admin.produccion@tinogasta.gob.ar';

  // 1. Cargar datos persistentes desde IndexedDB al iniciar
  useEffect(() => {
    async function inicializarAlmacenamientoLocal() {
      try {
        const registrosEnDisco = await dbObtenerTodos();

        if (registrosEnDisco.length === 0) {
          if (!isFirebaseConfigured) {
            // En desarrollo local sin Firebase se usan datos ficticios.
            await dbGuardarMultiples(MOCK_REGISTROS);
            setRegistros(MOCK_REGISTROS);
          } else {
            // En producción no se siembran productores ficticios.
            setRegistros([]);
          }
        } else {
          // Cargar los registros reales persistidos en el dispositivo
          setRegistros(registrosEnDisco);
        }
      } catch (error) {
        console.error('Error al inicializar IndexedDB:', error);
        setRegistros(MOCK_REGISTROS);
      } finally {
        setIsLoaded(true);
      }
    }

    inicializarAlmacenamientoLocal();
  }, []);

  // 2. Si Firebase está configurado, escuchar en tiempo real Firestore
  useEffect(() => {
    if (!isFirebaseConfigured) return;

    const unsubscribe = fsEscucharRegistros(
      async (registrosNube) => {
        if (registrosNube.length > 0) {
          // Conservar registros sólo locales (por ejemplo, pendientes de sincronizar).
          setRegistros((prev) => {
            const idsNube = new Set(registrosNube.map((r) => r.id));
            const soloLocales = prev.filter((r) => !idsNube.has(r.id));
            return [...registrosNube, ...soloLocales];
          });
          // Actualizar la réplica local de IndexedDB
          await dbGuardarMultiples(registrosNube);
        }
      },
      (err) => console.error('Error en listener de Firestore:', err)
    );

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // 3. Escuchar cambios de conectividad reales del dispositivo
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      sincronizarColaLocal();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [registros]);

  // Sincronizar registros locales hacia la cola pendiente (IndexedDB + Firebase)
  const sincronizarColaLocal = async () => {
    try {
      const todos = await dbObtenerTodos();
      const pendientesDeSubir = todos.filter((r) => r.estado === 'LOCAL');

      if (pendientesDeSubir.length > 0) {
        const actualizados = todos.map((r) => {
          if (r.estado === 'LOCAL') {
            const regSincronizado: RegistroProductorVid = {
              ...r,
              estado: 'PENDIENTE',
              historial: [
                ...r.historial,
                {
                  fecha: new Date().toISOString(),
                  usuario: usuarioAgente,
                  accion: 'ACTUALIZACION',
                  camposModificados: ['sincronizado_a_cola_firebase'],
                },
              ],
            };

            // Si Firebase está activo, enviar a la nube
            if (isFirebaseConfigured) {
              fsGuardarRegistro(regSincronizado).catch((e) =>
                console.error('Error subiendo a Firestore:', e)
              );
            }

            return regSincronizado;
          }
          return r;
        });

        await dbGuardarMultiples(actualizados);
        setRegistros(actualizados);

        setMensajeSincronizacion(
          `¡Conexión activa! Se sincronizaron ${pendientesDeSubir.length} registro(s) guardados en el celular hacia Firebase.`
        );
        setTimeout(() => setMensajeSincronizacion(null), 5000);
      }
    } catch (err) {
      console.error('Error en sincronización automática:', err);
    }
  };

  // Botón manual de alternar conectividad (para pruebas en escritorio)
  const handleToggleOnline = () => {
    const nuevoEstado = !isOnline;
    setIsOnline(nuevoEstado);
    if (nuevoEstado) {
      sincronizarColaLocal();
    }
  };

  // Guardar nuevo registro o actualización desde el formulario del agente
  const handleGuardarRegistro = async (nuevoRegistro: RegistroProductorVid) => {
    try {
      // 1. Guardar físicamente en IndexedDB local del navegador
      await dbGuardarRegistro(nuevoRegistro);
      setRegistros((prev) => [nuevoRegistro, ...prev]);

      // 2. Si hay conexión y Firebase está configurado, enviar a la nube
      if (isOnline && nuevoRegistro.estado === 'PENDIENTE' && isFirebaseConfigured) {
        await fsGuardarRegistro(nuevoRegistro);
      }
    } catch (error) {
      console.error('Error al guardar registro:', error);
      setRegistros((prev) => [nuevoRegistro, ...prev]);
    }
  };

  // Confirmar registro desde la oficina y enviar a Google Sheets
  const handleConfirmarRegistro = async (id: string) => {
    const registroAConfirmar = registros.find((r) => r.id === id);
    if (!registroAConfirmar) return;

    setMensajeSincronizacion('⏳ Enviando registro a Google Sheets...');

    const fecha = new Date().toISOString();
    const resultadoSheets = await enviarRegistroASheets(registroAConfirmar);

    // Si Sheets falla, el registro NO se marca como confirmado: sigue pendiente y se puede reintentar.
    if (!resultadoSheets.success) {
      const fallido: RegistroProductorVid = {
        ...registroAConfirmar,
        estado: 'PENDIENTE',
        enviadoSheets: false,
        historial: [
          ...registroAConfirmar.historial,
          {
            fecha,
            usuario: usuarioAdmin,
            accion: 'ACTUALIZACION',
            camposModificados: ['envio_a_sheets_fallido'],
          },
        ],
      };

      setRegistros((prev) => prev.map((r) => (r.id === id ? fallido : r)));
      await dbGuardarRegistro(fallido);
      if (isFirebaseConfigured) {
        await fsGuardarRegistro(fallido);
      }

      setMensajeSincronizacion(
        `⚠️ No se pudo guardar en Google Sheets: ${
          resultadoSheets.error || 'error de conexión'
        }. El registro sigue pendiente.`
      );
      setTimeout(() => setMensajeSincronizacion(null), 7000);
      return;
    }

    const confirmado: RegistroProductorVid = {
      ...registroAConfirmar,
      estado: 'CONFIRMADO',
      enviadoSheets: true,
      filaSheets: resultadoSheets.fila ?? registroAConfirmar.filaSheets,
      fechaRevision: fecha,
      revisadoPor: usuarioAdmin,
      historial: [
        ...registroAConfirmar.historial,
        {
          fecha,
          usuario: usuarioAdmin,
          accion: 'CONFIRMACION',
          camposModificados: ['estado_confirmado', 'enviado_a_sheets'],
        },
      ],
    };

    setRegistros((prev) => prev.map((r) => (r.id === id ? confirmado : r)));
    await dbGuardarRegistro(confirmado);
    if (isFirebaseConfigured) {
      await fsGuardarRegistro(confirmado);
    }

    const actualizacionCreoFila =
      registroAConfirmar.tipoTramite === 'ACTUALIZACION' && resultadoSheets.tipoTramite === 'ALTA';

    setMensajeSincronizacion(
      actualizacionCreoFila
        ? '⚠️ Se confirmó, pero Google Sheets creó una fila nueva. Revisá la planilla para evitar duplicados.'
        : `✓ Registro confirmado y guardado en Google Sheets${
            resultadoSheets.fila ? ` (Fila ${resultadoSheets.fila})` : ''
          }.`
    );
    setTimeout(() => setMensajeSincronizacion(null), 7000);
  };

  // Baja lógica
  const handleBajaLogica = async (id: string) => {
    const target = registros.find((r) => r.id === id);
    if (!target) return;

    const fecha = new Date().toISOString();
    const inactivo: RegistroProductorVid = {
      ...target,
      estado: 'INACTIVO',
      historial: [
        ...target.historial,
        {
          fecha,
          usuario: usuarioAdmin,
          accion: 'BAJA_LOGICA',
          camposModificados: ['estado_inactivo'],
        },
      ],
    };

    setRegistros((prev) => prev.map((r) => (r.id === id ? inactivo : r)));
    await dbGuardarRegistro(inactivo);
    if (isFirebaseConfigured) {
      await fsGuardarRegistro(inactivo);
    }

    // Si el registro ya está en la planilla, reflejar la baja lógica en Sheets.
    if (target.enviadoSheets || target.filaSheets) {
      const resultado = await enviarRegistroASheets({ ...inactivo, tipoTramite: 'BAJA' });
      setMensajeSincronizacion(
        resultado.success
          ? '✓ Baja lógica registrada también en Google Sheets.'
          : `⚠️ Baja lógica guardada localmente, pero no se pudo registrar en Google Sheets: ${
              resultado.error || 'error de conexión'
            }.`
      );
      setTimeout(() => setMensajeSincronizacion(null), 7000);
    }
  };

  // Restaurar baja lógica
  const handleRestaurar = async (id: string) => {
    const target = registros.find((r) => r.id === id);
    if (!target) return;

    const nuevoEstado: EstadoRegistro = target.enviadoSheets ? 'CONFIRMADO' : 'PENDIENTE';
    const fecha = new Date().toISOString();
    const restaurado: RegistroProductorVid = {
      ...target,
      estado: nuevoEstado,
      historial: [
        ...target.historial,
        {
          fecha,
          usuario: usuarioAdmin,
          accion: 'RESTAURACION',
          camposModificados: ['estado_restaurado'],
        },
      ],
    };

    setRegistros((prev) => prev.map((r) => (r.id === id ? restaurado : r)));
    await dbGuardarRegistro(restaurado);
    if (isFirebaseConfigured) {
      await fsGuardarRegistro(restaurado);
    }

    // Si el registro está en la planilla, reflejar la restauración en Sheets.
    if (target.enviadoSheets || target.filaSheets) {
      const resultado = await enviarRegistroASheets({ ...restaurado, tipoTramite: 'RESTAURACION' });
      setMensajeSincronizacion(
        resultado.success
          ? '✓ Restauración registrada también en Google Sheets.'
          : `⚠️ Restauración guardada localmente, pero no se pudo registrar en Google Sheets: ${
              resultado.error || 'error de conexión'
            }.`
      );
      setTimeout(() => setMensajeSincronizacion(null), 7000);
    }
  };

  // Actualizar un registro tras corregir en la oficina
  const handleActualizarRegistro = async (registroActualizado: RegistroProductorVid) => {
    // camposLimpiar es transitorio: se usa para Sheets pero no se persiste.
    const { camposLimpiar, ...registroParaGuardar } = registroActualizado;

    setRegistros((prev) =>
      prev.map((r) => (r.id === registroParaGuardar.id ? registroParaGuardar : r))
    );
    await dbGuardarRegistro(registroParaGuardar);
    if (isFirebaseConfigured) {
      await fsGuardarRegistro(registroParaGuardar);
    }

    // Si el registro ya está en la planilla, propagar la corrección a Sheets.
    if (registroParaGuardar.enviadoSheets || registroParaGuardar.filaSheets) {
      const paraSheets: RegistroProductorVid = {
        ...registroParaGuardar,
        ...(registroParaGuardar.filaSheets ? { tipoTramite: 'ACTUALIZACION' as const } : {}),
        ...(camposLimpiar && camposLimpiar.length > 0 ? { camposLimpiar } : {}),
      };

      const resultado = await enviarRegistroASheets(paraSheets);

      if (resultado.success) {
        const conFila: RegistroProductorVid = {
          ...registroParaGuardar,
          filaSheets: resultado.fila ?? registroParaGuardar.filaSheets,
          enviadoSheets: true,
        };
        setRegistros((prev) => prev.map((r) => (r.id === conFila.id ? conFila : r)));
        await dbGuardarRegistro(conFila);
        if (isFirebaseConfigured) {
          await fsGuardarRegistro(conFila);
        }
        setMensajeSincronizacion('✓ Corrección guardada también en Google Sheets.');
      } else {
        setMensajeSincronizacion(
          `⚠️ La corrección quedó guardada localmente, pero no se pudo actualizar Google Sheets: ${
            resultado.error || 'error de conexión'
          }.`
        );
      }
      setTimeout(() => setMensajeSincronizacion(null), 7000);
    }
  };

  const colaPendienteCount = registros.filter((r) => r.estado === 'PENDIENTE').length;

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="flex items-center gap-3 text-slate-600 font-semibold text-sm">
          <HardDriveDownload className="w-5 h-5 animate-bounce text-vinotinto-800" />
          <span>Cargando almacenamiento local (IndexedDB)...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <Navbar
        rol={rol}
        onCambiarRol={setRol}
        isOnline={isOnline}
        onToggleOnline={handleToggleOnline}
        colaPendienteCount={colaPendienteCount}
      />

      {/* Sync Toast Notification */}
      {mensajeSincronizacion && (
        <div className="bg-emerald-600 text-white text-xs font-semibold py-2.5 px-4 text-center shadow-md flex items-center justify-center gap-2 animate-bounce">
          <CloudUpload className="w-4 h-4" />
          <span>{mensajeSincronizacion}</span>
        </div>
      )}

      {/* Status Bar / Tech Telemetry */}
      <div className="max-w-6xl mx-auto px-4 pt-3 pb-2 w-full">
        <div className="bg-slate-100/80 border border-slate-200/90 rounded-2xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
            {/* Firestore Telemetry */}
            <div className="flex items-center gap-2 bg-white px-2.5 py-1 rounded-lg border border-slate-200/80 shadow-2xs">
              <span
                className={`w-2 h-2 rounded-full ${
                  isFirebaseConfigured
                    ? isOnline
                      ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.9)] animate-pulse'
                      : 'bg-amber-500'
                    : 'bg-slate-400'
                }`}
              ></span>
              <span className="font-semibold text-slate-700 text-[11px]">
                {isFirebaseConfigured
                  ? isOnline
                    ? 'Cloud Firestore: En línea'
                    : 'Cloud Firestore: Sin conexión'
                  : 'Almacenamiento Local (IndexedDB)'}
              </span>
            </div>

            {/* Sheets Telemetry */}
            <div className="flex items-center gap-2 bg-white px-2.5 py-1 rounded-lg border border-slate-200/80 shadow-2xs">
              <span
                className={`w-2 h-2 rounded-full ${
                  isSheetsConfigured
                    ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.9)] animate-pulse'
                    : 'bg-amber-400'
                }`}
              ></span>
              <span className="font-semibold text-slate-700 text-[11px]">
                {isSheetsConfigured
                  ? 'Google Sheets: Conectado (Hoja REGISTRO)'
                  : 'Google Sheets: Simulación Local'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-vinotinto-600"></span>
            <span>Rubro Oficial: <strong>VID (Vitivinicultura)</strong></span>
          </div>
        </div>
      </div>

      {/* Role View Routing */}
      <main className="flex-1">
        {rol === 'AGENTE' ? (
          <AgentForm
            isOnline={isOnline}
            onGuardarRegistro={handleGuardarRegistro}
            usuarioActual={usuarioAgente}
            productoresRegistrados={registros}
          />
        ) : (
          <AdminReview
            registros={registros}
            onConfirmarRegistro={handleConfirmarRegistro}
            onBajaLogica={handleBajaLogica}
            onRestaurar={handleRestaurar}
            onActualizarRegistro={handleActualizarRegistro}
            usuarioAdmin={usuarioAdmin}
          />
        )}
      </main>

      {/* Institutional & Academic Footer */}
      <footer className="bg-white border-t border-slate-200/80 py-5 text-center text-xs text-slate-500 mt-10">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-slate-500">
          <div className="text-left">
            <p className="font-bold text-slate-800 text-xs">
              Secretaría de Producción · Municipalidad de Tinogasta, Catamarca
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Proyecto de Pasantía y Seminario Final Universitario · Convocatoria 2026
            </p>
          </div>
          <div className="text-right sm:text-right text-[11px] text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-medium px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              PWA Offline-First · Cloud Firestore · Google Apps Script
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
