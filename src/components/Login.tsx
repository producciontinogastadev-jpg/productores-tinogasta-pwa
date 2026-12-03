import React, { useState } from 'react';
import { Grape, Loader2, LogIn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function mensajeErrorAuth(codigo: string): string {
  if (codigo.includes('invalid-credential') || codigo.includes('user-not-found') || codigo.includes('wrong-password')) {
    return 'El correo o la contraseña no son correctos.';
  }
  if (codigo.includes('too-many-requests')) {
    return 'Se bloquearon temporalmente los intentos. Esperá unos minutos e intentá nuevamente.';
  }
  if (codigo.includes('network-request-failed')) {
    return 'No se pudo conectar. Revisá tu conexión a internet e intentá nuevamente.';
  }
  if (codigo.includes('user-disabled')) {
    return 'Esta cuenta está deshabilitada. Comunicate con la persona administradora.';
  }
  return 'No se pudo iniciar sesión. Verificá los datos o comunicate con la persona administradora.';
}

export const Login: React.FC = () => {
  const { iniciarSesion } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setCargando(true);
    setError(null);
    try {
      await iniciarSesion(email, password);
    } catch (loginError) {
      const codigo =
        typeof loginError === 'object' && loginError !== null && 'code' in loginError
          ? String(loginError.code)
          : '';
      setError(mensajeErrorAuth(codigo));
    } finally {
      setCargando(false);
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <section className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-xl p-7 sm:p-9">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-vinotinto-900 text-white flex items-center justify-center mb-4">
            <Grape className="w-7 h-7" />
          </div>
          <p className="text-xs font-bold tracking-wider uppercase text-vinotinto-800">
            Secretaría de Producción
          </p>
          <h1 className="text-2xl font-black text-slate-900 mt-1">Sistema de Productores</h1>
          <p className="text-sm text-slate-500 mt-2">Ingresá con la cuenta asignada para continuar.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm font-semibold text-slate-700">
            Correo electrónico
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-slate-900 outline-none focus:border-vinotinto-700 focus:ring-2 focus:ring-vinotinto-100"
            />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Contraseña
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-slate-900 outline-none focus:border-vinotinto-700 focus:ring-2 focus:ring-vinotinto-100"
            />
          </label>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-3 text-sm text-red-800">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={cargando}
            className="w-full inline-flex justify-center items-center gap-2 rounded-xl bg-vinotinto-900 px-4 py-3 font-bold text-white hover:bg-vinotinto-800 disabled:opacity-60"
          >
            {cargando ? <Loader2 className="w-4 h-4 animate-spin" /> : <LogIn className="w-4 h-4" />}
            {cargando ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>
      </section>
    </main>
  );
};
