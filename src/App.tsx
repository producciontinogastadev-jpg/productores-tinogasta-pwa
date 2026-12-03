import React, { useState, useEffect, useRef } from 'react';
import type { User } from 'firebase/auth';
import { ProductorPadron, RegistroProductorVid, RolUsuario, EstadoRegistro, PerfilUsuario } from './types';
import { MOCK_PADRON, MOCK_REGISTROS } from './data/mockData';
import {
  dbObtenerTodos,
  dbGuardarRegistro,
  dbGuardarMultiples,
  dbObtenerPadron,
  dbGuardarPadronMultiples,
} from './services/db';
import {
  isFirebaseConfigured,
  fsGuardarRegistro,
  fsEscucharRegistros,
  fsEscucharPadron,
  fsGuardarProductorPadron,
  fsCargarPadronDemo,
} from './services/firebase';
import { enviarRegistroASheets, isSheetsLiveEnabled, ResultadoSheets } from './services/sheets';
import { Navbar } from './components/Navbar';
import { AgentForm } from './components/AgentForm';
import { AdminReview } from './components/AdminReview';
import { CloudUpload, HardDriveDownload } from 'lucide-react';

interface AppProps {
  isDemoMode?: boolean;
  usuario?: User;
  perfil?: PerfilUsuario;
  onCerrarSesion?: () => Promise<void>;
}

export const App: React.FC<AppProps> = ({
  isDemoMode = false,
  usuario,
  perfil,
  onCerrarSesion,
}) => {
  const [registros, setRegistros] = useState<RegistroProductorVid[]>([]);
  const [padronProductores, setPadronProductores] = useState<ProductorPadron[]>([]);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [rolDemo, setRolDemo] = useState<RolUsuario>('AGENTE');
  const rol = perfil?.rol ?? rolDemo;
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [mensajeSincronizacion, setMensajeSincronizacion] = useState<string | null>(null);
  const [errorSesion, setErrorSesion] = useState<string | null>(null);
  const [confirmandoRegistroId, setConfirmandoRegistroId] = useState<string | null>(null);
  const confirmacionEnCurso = useRef(false);

  const usuarioAgente = usuario?.email || 'agente-demo@local';
  const usuarioAdmin = perfil?.nombre || usuario?.email || 'administrador-demo@local';

  // 1. Cargar datos persistentes desde IndexedDB al iniciar
  useEffect(() => {
    async function inicializarAlmacenamientoLocal() {
      try {
        const registrosEnDisco = await dbObtenerTodos();
        const padronEnDisco = await dbObtenerPadron();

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
          const idsDemo = new Set(MOCK_REGISTROS.map((registro) => registro.id));
          const registrosDemoMarcadosComoEnviados =
            import.meta.env.DEV &&
            !isFirebaseConfigured &&
            !isSheetsLiveEnabled &&
            registrosEnDisco.some(
              (registro) =>
                idsDemo.has(registro.id) && (registro.enviadoSheets || registro.filaSheets !== undefined)
            );

          if (registrosDemoMarcadosComoEnviados) {
            const registrosNormalizados = registrosEnDisco.map((registro) =>
              idsDemo.has(registro.id)
                ? { ...registro, enviadoSheets: false, filaSheets: undefined }
                : registro
            );
            await dbGuardarMultiples(registrosNormalizados);
            setRegistros(registrosNormalizados);
          } else {
            setRegistros(registrosEnDisco);
          }
        }

        if (padronEnDisco.length > 0) {
          setPadronProductores(padronEnDisco);
        } else if (!isFirebaseConfigured && import.meta.env.DEV) {
          await dbGuardarPadronMultiples(MOCK_PADRON);
          setPadronProductores(MOCK_PADRON);
        }
      } catch (error) {
        console.error('Error al inicializar IndexedDB:', error);
        setRegistros(MOCK_REGISTROS);
        setPadronProductores(import.meta.env.DEV ? MOCK_PADRON : []);
      } finally {
        setIsLoaded(true);
      }
    }

    inicializarAlmacenamientoLocal();
  }, []);

  useEffect(() => {
    if (!isFirebaseConfigured) return;

    const unsubscribe = fsEscucharPadron(
      async (productoresNube) => {
        await dbGuardarPadronMultiples(productoresNube);
        setPadronProductores(productoresNube);
      },
      (error) => {
        console.error('Error al escuchar el padrón de Firestore:', error);
        setMensajeSincronizacion(`No se pudo actualizar el padrón local: ${error.message}`);
      }
    );

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  // 2. Si Firebase está configurado, escuchar en tiempo real Firestore
  useEffect(() => {
    if (!isFirebaseConfigured || !usuario || !perfil?.activo) return;

    const unsubscribe = fsEscucharRegistros(
      usuario.uid,
      perfil.rol,
      async (registrosNube) => {
        setRegistros((prev) => {
          const idsNube = new Set(registrosNube.map((r) => r.id));
          const soloLocales = prev.filter(
            (registro) =>
              !idsNube.has(registro.id) &&
              (perfil.rol === 'ADMINISTRADOR' || registro.creadoPorUid === usuario.uid)
          );
          return [...registrosNube, ...soloLocales];
        });

        if (registrosNube.length > 0) {
          // Actualizar la réplica local de IndexedDB
          await dbGuardarMultiples(registrosNube);
        }
      },
      (err) => console.error('Error en listener de Firestore:', err)
    );

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [perfil?.activo, perfil?.rol, usuario?.uid]);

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
        if (!isFirebaseConfigured) {
          if (!import.meta.env.DEV || !isDemoMode) return;

          const actualizados = todos.map((registro) =>
            registro.estado === 'LOCAL'
              ? {
                  ...registro,
                  estado: 'PENDIENTE' as const,
                  historial: [
                    ...registro.historial,
                    {
                      fecha: new Date().toISOString(),
                      usuario: usuarioAgente,
                      accion: 'ACTUALIZACION' as const,
                      camposModificados: ['sincronizado_a_cola_demo_local'],
                    },
                  ],
                }
              : registro
          );
          await dbGuardarMultiples(actualizados);
          setRegistros(actualizados);
          setMensajeSincronizacion('Modo demostración local: la solicitud está en cola; Firebase no está conectado.');
          setTimeout(() => setMensajeSincronizacion(null), 5000);
          return;
        }

        const actualizados = [...todos.filter((r) => r.estado !== 'LOCAL')];
        let sincronizados = 0;
        let fallidos = 0;

        for (const registro of pendientesDeSubir) {
          const regSincronizado: RegistroProductorVid = {
            ...registro,
            estado: 'PENDIENTE',
            historial: [
              ...registro.historial,
              {
                fecha: new Date().toISOString(),
                usuario: usuarioAgente,
                accion: 'ACTUALIZACION',
                camposModificados: ['sincronizado_a_cola_firebase'],
              },
            ],
          };

          try {
            await fsGuardarRegistro(regSincronizado);
            actualizados.push(regSincronizado);
            sincronizados += 1;
          } catch (error) {
            console.error(`Error sincronizando el registro ${registro.id}:`, error);
            actualizados.push(registro);
            fallidos += 1;
          }
        }

        await dbGuardarMultiples(actualizados);
        setRegistros(actualizados);

        setMensajeSincronizacion(`Sincronizados: ${sincronizados}. Pendientes por error: ${fallidos}.`);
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

  const handleCerrarSesion = async () => {
    if (!onCerrarSesion) return;
    try {
      await onCerrarSesion();
    } catch (error) {
      const detalle = error instanceof Error ? error.message : 'Error desconocido';
      setErrorSesion(`No se pudo cerrar la sesión: ${detalle}`);
    }
  };

  // Guardar nuevo registro o actualización desde el formulario del agente
  const handleGuardarRegistro = async (nuevoRegistro: RegistroProductorVid): Promise<boolean> => {
    const esDemoLocal = import.meta.env.DEV && isDemoMode && !isFirebaseConfigured;
    const debeQuedarLocal = nuevoRegistro.estado === 'LOCAL' || (!isFirebaseConfigured && !esDemoLocal);
    const registroConAutor: RegistroProductorVid = {
      ...nuevoRegistro,
      ...(debeQuedarLocal ? { estado: 'LOCAL' as const } : {}),
      ...(usuario ? { creadoPor: usuario.email || nuevoRegistro.creadoPor, creadoPorUid: usuario.uid } : {}),
    };

    await dbGuardarRegistro(registroConAutor);
    setRegistros((prev) => [registroConAutor, ...prev]);

    if (!isOnline || registroConAutor.estado !== 'PENDIENTE') return false;
    if (!isFirebaseConfigured) return esDemoLocal;

    try {
      await fsGuardarRegistro(registroConAutor);
      return true;
    } catch (error) {
      console.error('Error sincronizando el registro con Firestore:', error);
      const local = { ...registroConAutor, estado: 'LOCAL' as const };
      await dbGuardarRegistro(local);
      setRegistros((prev) => prev.map((registro) => (registro.id === local.id ? local : registro)));
      const detalle = error instanceof Error ? error.message : 'Error desconocido';
      setMensajeSincronizacion(`⚠️ Guardado en este dispositivo; no se pudo sincronizar con Firebase: ${detalle}`);
      setTimeout(() => setMensajeSincronizacion(null), 8000);
      return false;
    }
  };

  const handleCargarPadronDemo = async () => {
    if (!import.meta.env.DEV) {
      throw new Error('Los datos ficticios solo se pueden cargar en desarrollo.');
    }

    if (isFirebaseConfigured) {
      await fsCargarPadronDemo();
    }

    await dbGuardarPadronMultiples(MOCK_PADRON);
    setPadronProductores(MOCK_PADRON);
  };

  const handleConfirmarRegistro = async (id: string) => {
    if (confirmacionEnCurso.current) return;

    confirmacionEnCurso.current = true;
    setConfirmandoRegistroId(id);
    try {
      await procesarConfirmacionRegistro(id);
    } catch (error) {
      console.error('No se pudo completar la confirmación del registro:', error);
      const detalle = error instanceof Error ? error.message : 'error desconocido';
      setMensajeSincronizacion(
        `No se pudo completar la confirmación: ${detalle}. Verificá Google Sheets antes de reintentar.`
      );
    } finally {
      confirmacionEnCurso.current = false;
      setConfirmandoRegistroId(null);
    }
  };

  // Confirmar registro desde la oficina y enviar a Google Sheets
  const procesarConfirmacionRegistro = async (id: string) => {
    const registroAConfirmar = registros.find((r) => r.id === id);
    if (!registroAConfirmar) return;

    setMensajeSincronizacion(
      isSheetsLiveEnabled
        ? '⏳ Enviando registro a Google Sheets...'
        : '⏳ Simulando la aprobación local; no se modificará Google Sheets...'
    );

    const fecha = new Date().toISOString();
    const resultadoSheets: ResultadoSheets = registroAConfirmar.enviadoSheets
      ? { success: true, fila: registroAConfirmar.filaSheets }
      : await enviarRegistroASheets(registroAConfirmar);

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
      enviadoSheets: isSheetsLiveEnabled,
      filaSheets: isSheetsLiveEnabled
        ? resultadoSheets.fila ?? registroAConfirmar.filaSheets
        : undefined,
      fechaRevision: fecha,
      revisadoPor: usuarioAdmin,
      historial: [
        ...registroAConfirmar.historial,
        {
          fecha,
          usuario: usuarioAdmin,
          accion: 'CONFIRMACION',
          camposModificados: isSheetsLiveEnabled
            ? ['estado_confirmado', 'enviado_a_sheets']
            : ['estado_confirmado_en_demo'],
        },
      ],
    };

    const { productorExistenteId, ...datosProductorPadron } = confirmado;
    const productorPadronConfirmado: ProductorPadron = {
      ...datosProductorPadron,
      id: productorExistenteId || registroAConfirmar.id,
      actualizadoEn: fecha,
    };

    try {
      if (isFirebaseConfigured) {
        await fsGuardarProductorPadron(productorPadronConfirmado);
      }
      await dbGuardarPadronMultiples([productorPadronConfirmado]);
      setPadronProductores((prev) => [
        productorPadronConfirmado,
        ...prev.filter((productor) => productor.id !== productorPadronConfirmado.id),
      ]);
    } catch (error) {
      const pendienteReplica: RegistroProductorVid = {
        ...registroAConfirmar,
        estado: 'PENDIENTE',
        enviadoSheets: isSheetsLiveEnabled,
        filaSheets: isSheetsLiveEnabled
          ? resultadoSheets.fila ?? registroAConfirmar.filaSheets
          : undefined,
      };
      await dbGuardarRegistro(pendienteReplica);
      setRegistros((prev) => prev.map((r) => (r.id === id ? pendienteReplica : r)));
      const detalle = error instanceof Error ? error.message : 'Error desconocido';
      setMensajeSincronizacion(
        `${isSheetsLiveEnabled ? 'Google Sheets recibió el cambio' : 'La aprobación quedó simulada sin modificar Google Sheets'}, pero no se pudo completar la actualización del padrón: ${detalle}. La solicitud sigue pendiente para reintento.`
      );
      if (isFirebaseConfigured) {
        try {
          await fsGuardarRegistro(pendienteReplica);
        } catch (errorReplica) {
          console.error('No se pudo actualizar la solicitud pendiente en Firestore:', errorReplica);
        }
      }
      setTimeout(() => setMensajeSincronizacion(null), 8000);
      return;
    }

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
        : isSheetsLiveEnabled
        ? `✓ Registro confirmado y guardado en Google Sheets${
            resultadoSheets.fila ? ` (Fila ${resultadoSheets.fila})` : ''
          }.`
        : '✓ Aprobación simulada localmente. No se modificó Google Sheets.'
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
        isDemoMode={isDemoMode}
        usuarioActual={usuario?.email || perfil?.nombre || 'Modo demostración'}
        onCambiarRol={setRolDemo}
        onCerrarSesion={handleCerrarSesion}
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
      {errorSesion && (
        <div role="alert" className="bg-red-50 text-red-800 border-b border-red-200 text-sm py-2 px-4 text-center">
          {errorSesion}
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
                  isSheetsLiveEnabled
                    ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.9)] animate-pulse'
                    : 'bg-amber-400'
                }`}
              ></span>
              <span className="font-semibold text-slate-700 text-[11px]">
                {isSheetsLiveEnabled
                  ? 'Google Sheets: Conectado (Hoja REGISTRO)'
                  : import.meta.env.DEV
                    ? 'Google Sheets: Simulación segura (desarrollo)'
                    : 'Google Sheets: No configurado'}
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
              productoresPadron={padronProductores}
              esDemoPadron={import.meta.env.DEV}
              esDemoLocal={import.meta.env.DEV && isDemoMode && !isFirebaseConfigured}
          />
        ) : (
          <AdminReview
            registros={registros}
              padronProductores={padronProductores}
            onConfirmarRegistro={handleConfirmarRegistro}
            confirmandoRegistroId={confirmandoRegistroId}
            onBajaLogica={handleBajaLogica}
            onRestaurar={handleRestaurar}
            onActualizarRegistro={handleActualizarRegistro}
            usuarioAdmin={usuarioAdmin}
              esDemoPadron={import.meta.env.DEV}
              esSheetsSimulado={!isSheetsLiveEnabled}
              puedeCargarPadronDemo={import.meta.env.DEV && (isDemoMode || perfil?.rol === 'ADMINISTRADOR')}
              onCargarPadronDemo={handleCargarPadronDemo}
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
