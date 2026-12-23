import type { EstatusPase, EstatusVacacion, TipoPase } from './checador';

/** "2026-12-03" → "3 dic 2026" */
export function formatFecha(fecha: string) {
  const [anio = 0, mes = 1, dia = 1] = fecha.split('-').map(Number);
  return new Date(anio, mes - 1, dia).toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatMinutos(minutos: number) {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return [h && `${h} h`, (m || !h) && `${m} min`].filter(Boolean).join(' ');
}

/** "2026-12-03 08:01:15" → "08:01" */
export const horaDe = (fecha: string) => fecha.slice(11, 16);

/** Date → "YYYY-MM-DD" en hora local */
export const isoFecha = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Date → "HH:mm" */
export const isoHora = (d: Date) =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export const hoy = () => isoFecha(new Date());

export const periodo = (inicio: string, fin: string) =>
  inicio === fin ? formatFecha(inicio) : `${formatFecha(inicio)} – ${formatFecha(fin)}`;

export const nombreCompleto = (e: { nombre: string; paterno: string; materno: string | null }) =>
  [e.nombre, e.paterno, e.materno].filter(Boolean).join(' ');

export const horarioPase = (p: { hora: string; horaRegreso: string | null }) =>
  p.horaRegreso ? `${p.hora} – ${p.horaRegreso}` : p.hora;

export const TIPOS_PASE: Record<TipoPase, { texto: string; descripcion: string; hora: string }> = {
  salida_sin_regreso: {
    texto: 'Salida sin regreso',
    descripcion: 'Sales antes de tu hora de salida y ya no regresas',
    hora: 'Hora de salida',
  },
  entrada_extraordinaria: {
    texto: 'Entrada extraordinaria',
    descripcion: 'Entras antes de tu hora de entrada',
    hora: 'Hora de entrada',
  },
  salida_intermedia: {
    texto: 'Salida intermedia',
    descripcion: 'Sales y regresas a la empresa',
    hora: 'Hora de salida',
  },
};

export type Tono = 'pendiente' | 'ok' | 'error' | 'neutro';

export const ESTATUS_PASE: Record<EstatusPase, { texto: string; tono: Tono }> = {
  pendiente: { texto: 'Pendiente', tono: 'pendiente' },
  autorizado: { texto: 'Autorizado', tono: 'ok' },
  rechazado: { texto: 'Rechazado', tono: 'error' },
};

export const ESTATUS_VACACION: Record<EstatusVacacion, { texto: string; tono: Tono }> = {
  pendiente: { texto: 'Pendiente', tono: 'pendiente' },
  autorizada: { texto: 'Autorizada', tono: 'ok' },
  rechazada: { texto: 'Rechazada', tono: 'error' },
};
