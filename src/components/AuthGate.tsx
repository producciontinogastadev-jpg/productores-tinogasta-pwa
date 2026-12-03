import React from 'react';
import { Loader2, LogOut, ShieldAlert } from 'lucide-react';
import { isFirebaseConfigured, auth, db } from '../services/firebase';
import { useAuth } from '../context/AuthContext';
import { App } from '../App';
import { Login } from './Login';

const PantallaAcceso: React.FC<{
  titulo: string;
  detalle: string;
  mostrarSalir?: boolean;
}> = ({ titulo, detalle, mostrarSalir = true }) => {
  const { cerrarSesion } = useAuth();
  const [error, setError] = React.useState<string | null>(null);

  const salir = async () => {
    try {
      await cerrarSesion();
    } catch (logoutError) {
      setError(logoutError instanceof Error ? logoutError.message : 'No se pudo cerrar la sesión.');
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <section className="max-w-lg w-full bg-white rounded-3xl border border-slate-200 shadow-lg p-7 text-center">
        <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto mb-4" />
        <h1 className="text-xl font-black text-slate-900">{titulo}</h1>
        <p className="text-sm text-slate-600 mt-2">{detalle}</p>
        {error && <p role="alert" className="text-sm text-red-700 mt-3">{error}</p>}
        {mostrarSalir && (
          <button
            onClick={salir}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white"
          >
            <LogOut className="w-4 h-4" />
            Cerrar sesión
          </button>
        )}
      </section>
    </main>
  );
};

export const AuthGate: React.FC = () => {
  const { usuario, perfil, estado, error, cerrarSesion } = useAuth();

  if (!isFirebaseConfigured) {
    if (import.meta.env.DEV) return <App isDemoMode />;
    return (
      <PantallaAcceso
        titulo="Servicio no configurado"
        detalle="La aplicación no puede iniciar de forma segura porque falta la configuración de Firebase."
        mostrarSalir={false}
      />
    );
  }

  if (!auth || !db) {
    return (
      <PantallaAcceso
        titulo="No se pudo iniciar Firebase"
        detalle="Revisá la configuración del proyecto y volvé a cargar la aplicación."
        mostrarSalir={false}
      />
    );
  }

  if (estado === 'cargando' || estado === 'cargando-perfil') {
    return (
      <main className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-600">
        <div className="flex items-center gap-3 font-semibold">
          <Loader2 className="w-5 h-5 animate-spin text-vinotinto-800" />
          Verificando acceso...
        </div>
      </main>
    );
  }

  if (estado === 'sin-sesion') return <Login />;

  if (estado === 'sin-perfil') {
    return (
      <PantallaAcceso
        titulo="Acceso todavía no habilitado"
        detalle="La cuenta existe, pero no tiene un perfil activo asignado. Comunicate con la persona administradora."
      />
    );
  }

  if (estado === 'inactivo') {
    return (
      <PantallaAcceso
        titulo="Cuenta deshabilitada"
        detalle="Tu perfil está marcado como inactivo. Comunicate con la persona administradora."
      />
    );
  }

  if (estado === 'error') {
    return (
      <PantallaAcceso
        titulo="No se pudo verificar el perfil"
        detalle={error || 'Revisá tu conexión y que las reglas de Firestore estén publicadas.'}
      />
    );
  }

  if (!usuario || !perfil || !perfil.activo) return <Login />;
  return <App usuario={usuario} perfil={perfil} onCerrarSesion={cerrarSesion} />;
};
