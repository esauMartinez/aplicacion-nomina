import * as SecureStore from 'expo-secure-store';
import { createContext, use, useCallback, useEffect, useState, type PropsWithChildren } from 'react';

import { api, ApiError } from './api';
import { quitarPush, registrarPush } from './push';

const TOKEN_KEY = 'token';

/** Datos del empleado que expone GET /auth/me (sin sueldos ni datos personales) */
export interface Empleado {
  id: string;
  numeroEmpleado: string;
  nombre: string;
  paterno: string;
  materno: string | null;
}

export interface Me {
  username: string;
  tipo: string;
  empleado: Empleado | null;
  empresaActiva: { id: string; razonSocial: string } | null;
  /** Qué secciones del checador activó la empresa y si pide selfie (GET /checador/opciones) */
  opciones: { permisos: boolean; vacaciones: boolean; selfie: boolean };
}

type LoginResponse = { access_token: string } | { requiereEmpresa: true };

interface Session {
  me: Me | null;
  token: string | null;
  isLoading: boolean;
  signIn: (username: string, password: string) => Promise<void>;
  signOut: () => void;
}

const SessionContext = createContext<Session | null>(null);

export function useSession() {
  const session = use(SessionContext);
  if (!session) throw new Error('useSession debe usarse dentro de <SessionProvider>');
  return session;
}

async function cargarMe(token: string) {
  const me = await api<Omit<Me, 'opciones'>>('/auth/me', { token });
  // Esta app es el perfil del empleado: los usuarios administrativos usan la web
  if (me.tipo !== 'empleado' || !me.empleado) {
    throw new ApiError('Esta aplicación es solo para empleados');
  }
  // Se cargan con la sesión: ocultar pestañas después reinicia el navegador de pestañas
  const opciones = await api<Me['opciones']>('/checador/opciones', { token });
  return { ...me, opciones };
}

export function SessionProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Estable por sesión: useApi lo usa como dependencia de sus efectos
  const signOut = useCallback(() => {
    if (token) quitarPush(token);
    setToken(null);
    setMe(null);
    SecureStore.deleteItemAsync(TOKEN_KEY);
  }, [token]);

  // Restaura la sesión guardada; si el token expiró o no sirve, la cierra
  useEffect(() => {
    (async () => {
      const guardado = await SecureStore.getItemAsync(TOKEN_KEY);
      if (guardado) {
        try {
          setMe(await cargarMe(guardado));
          setToken(guardado);
          registrarPush(guardado); // sin esperar: el token de Expo puede cambiar
        } catch (e) {
          // Sin conexión no se borra el token: se reintenta al abrir de nuevo
          if (e instanceof ApiError && e.status) await SecureStore.deleteItemAsync(TOKEN_KEY);
        }
      }
      setIsLoading(false);
    })();
  }, []);

  async function signIn(username: string, password: string) {
    const res = await api<LoginResponse>('/auth/login', { body: { username, password } });
    // shortcut: un empleado tiene una sola empresa; si algún día tiene varias, agregar selector de empresa
    if (!('access_token' in res)) throw new ApiError('Esta aplicación es solo para empleados');
    const nuevoMe = await cargarMe(res.access_token);
    await SecureStore.setItemAsync(TOKEN_KEY, res.access_token);
    setMe(nuevoMe);
    setToken(res.access_token);
    registrarPush(res.access_token);
  }

  return (
    <SessionContext value={{ me, token, isLoading, signIn, signOut }}>{children}</SessionContext>
  );
}
