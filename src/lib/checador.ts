import * as Crypto from 'expo-crypto';
import * as Device from 'expo-device';
import * as SecureStore from 'expo-secure-store';
import { useCallback, useEffect, useState } from 'react';

import { api, ApiError } from './api';
import { useSession } from './session';

// Tipos de /checador/* (mismos que client/src/modules/checador/interfaces)

export type EstatusPase = 'pendiente' | 'autorizado' | 'rechazado';
export type EstatusVacacion = 'pendiente' | 'autorizada' | 'rechazada';
export type TipoPase = 'salida_sin_regreso' | 'entrada_extraordinaria' | 'salida_intermedia';
export type EstatusTiempoExtra = 'autorizado' | 'rechazado';

export interface ChecadaHoy {
  /** Hora local del servidor, YYYY-MM-DD HH:mm:ss */
  fecha: string;
  origen: 'reloj' | 'movil';
}

export interface EmpleadoEquipo {
  id: string;
  numeroEmpleado: string;
  nombre: string;
  paterno: string;
  materno: string | null;
}

export interface PermisoChecador {
  id: string;
  fecha: string;
  tipo: TipoPase;
  hora: string;
  horaRegreso: string | null;
  destino: string;
  estatus: EstatusPase;
  comentarioAutorizacion: string | null;
  motivo: { nombre: string };
}

export interface MisPermisos {
  /** false: su supervisor pide sus permisos */
  puedePedir: boolean;
  permisos: PermisoChecador[];
}

export interface PermisosDeEquipo {
  equipo: EmpleadoEquipo[];
  permisos: (PermisoChecador & { empleado: Pick<EmpleadoEquipo, 'id' | 'nombre' | 'paterno' | 'materno'> })[];
}

export interface SolicitudPermiso {
  empleadoId?: string;
  fecha: string;
  tipo: TipoPase;
  hora: string;
  horaRegreso: string | null;
  destino: string;
  motivoId: string;
  observaciones: string | null;
}

export interface MisVacaciones {
  saldo: { disponibles: number };
  vacaciones: {
    id: string;
    fechaInicio: string;
    fechaFin: string;
    dias: number;
    estatus: EstatusVacacion;
    comentarioAutorizacion: string | null;
  }[];
}

export interface MiTiempoExtra {
  fecha: string;
  minutosAutorizados: number | null;
}

export interface TiempoExtraEquipo {
  empleado: EmpleadoEquipo;
  fecha: string;
  salidaEsperada: string | null;
  /** YYYY-MM-DD HH:mm */
  salida: string | null;
  minutosExtra: number;
  extra: { estatus: EstatusTiempoExtra; minutosAutorizados: number | null } | null;
}

export interface TiempoExtraDeEquipo {
  /** posterior: autoriza lo ya trabajado; previa: autoriza antes */
  metodo: 'posterior' | 'previa';
  equipo: EmpleadoEquipo[];
  dias: TiempoExtraEquipo[];
}

export interface DecisionTiempoExtra {
  empleadoId: string;
  fecha: string;
  estatus: EstatusTiempoExtra;
  minutosAutorizados?: number;
}

/** GET con el token de la sesión; un 401 (token vencido) cierra la sesión */
export function useApi<T>(path: string) {
  const { token, signOut } = useSession();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(true);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let vigente = true; // ignora respuestas de una petición reemplazada
    api<T>(path, { token })
      .then((d) => {
        if (!vigente) return;
        setData(d);
        setError(null);
      })
      .catch((e) => {
        if (!vigente) return;
        if (e instanceof ApiError && e.status === 401) signOut();
        setError(e instanceof Error ? e.message : 'Ocurrió un error inesperado');
      })
      .finally(() => vigente && setCargando(false));
    return () => {
      vigente = false;
    };
  }, [path, token, signOut, version]);

  const recargar = useCallback(() => {
    setCargando(true);
    setVersion((v) => v + 1);
  }, []);

  return { data, error, cargando, recargar };
}

/** POST/PUT con el token de la sesión */
export function useEnviar() {
  const { token, signOut } = useSession();
  return async (path: string, body: unknown, method?: 'PUT') => {
    try {
      return await api(path, { token, body, method });
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) signOut();
      throw e;
    }
  };
}

const CLAVE_DISPOSITIVO = 'checador.dispositivoId';

/**
 * El servidor solo deja checar desde el primer dispositivo que usó el empleado.
 * Se identifica con un UUID guardado aquí: reinstalar la app cuenta como dispositivo nuevo.
 */
export async function dispositivo() {
  let dispositivoId = await SecureStore.getItemAsync(CLAVE_DISPOSITIVO);
  if (!dispositivoId) {
    dispositivoId = Crypto.randomUUID();
    await SecureStore.setItemAsync(CLAVE_DISPOSITIVO, dispositivoId);
  }
  // "Android 14 · Pixel 7" para que el administrador lo reconozca (máx. 100 caracteres)
  const dispositivoNombre = [
    [Device.osName, Device.osVersion].filter(Boolean).join(' '),
    Device.modelName,
  ]
    .filter(Boolean)
    .join(' · ')
    .slice(0, 100);
  return { dispositivoId, dispositivoNombre: dispositivoNombre || 'Celular' };
}
