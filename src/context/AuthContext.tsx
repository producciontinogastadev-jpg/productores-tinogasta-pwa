import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import type { PerfilUsuario } from '../types';
import { cerrarSesion, escucharPerfil, iniciarSesion, observarSesion } from '../services/auth';

type EstadoAutenticacion =
  | 'cargando'
  | 'sin-sesion'
  | 'cargando-perfil'
  | 'activo'
  | 'sin-perfil'
  | 'inactivo'
  | 'error';

interface AuthContextValue {
  usuario: User | null;
  perfil: PerfilUsuario | null;
  estado: EstadoAutenticacion;
  error: string | null;
  iniciarSesion: (email: string, password: string) => Promise<void>;
  cerrarSesion: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [usuario, setUsuario] = useState<User | null>(null);
  const [perfil, setPerfil] = useState<PerfilUsuario | null>(null);
  const [estado, setEstado] = useState<EstadoAutenticacion>('cargando');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelarPerfil: (() => void) | null = null;
    const cancelarSesion = observarSesion(
      (usuarioActual) => {
        cancelarPerfil?.();
        cancelarPerfil = null;
        setError(null);
        setPerfil(null);
        setUsuario(usuarioActual);

        if (!usuarioActual) {
          setEstado('sin-sesion');
          return;
        }

        setEstado('cargando-perfil');
        try {
          cancelarPerfil = escucharPerfil(
            usuarioActual.uid,
            (perfilActual) => {
              setPerfil(perfilActual);
              if (!perfilActual) {
                setEstado('sin-perfil');
              } else {
                setEstado(perfilActual.activo ? 'activo' : 'inactivo');
              }
            },
            (errorPerfil) => {
              setError(errorPerfil.message);
              setEstado('error');
            }
          );
        } catch (errorPerfil) {
          setError(errorPerfil instanceof Error ? errorPerfil.message : 'Error al cargar el perfil.');
          setEstado('error');
        }
      },
      (errorSesion) => {
        setError(errorSesion.message);
        setEstado('error');
      }
    );

    return () => {
      cancelarPerfil?.();
      cancelarSesion?.();
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      usuario,
      perfil,
      estado,
      error,
      iniciarSesion,
      cerrarSesion,
    }),
    [usuario, perfil, estado, error]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider.');
  return context;
}
