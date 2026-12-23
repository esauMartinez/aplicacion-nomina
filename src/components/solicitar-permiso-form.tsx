import { useState } from 'react';

import { ThemedText } from '@/components/themed-text';
import { Aviso, Boton, Campo, CampoFecha, Opciones, Tarjeta } from '@/components/ui/form';
import { useApi, useEnviar, type EmpleadoEquipo, type TipoPase } from '@/lib/checador';
import { hoy, nombreCompleto, TIPOS_PASE } from '@/lib/formato';

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const TIPOS = (Object.keys(TIPOS_PASE) as TipoPase[]).map((valor) => ({ valor, ...TIPOS_PASE[valor] }));

type Errores = Partial<Record<'empleadoId' | 'fecha' | 'hora' | 'horaRegreso' | 'destino' | 'motivoId', string>>;

/** Con `equipo` el supervisor elige por quién lo pide; sin él, es el propio */
export function SolicitarPermisoForm({
  equipo,
  onEnviado,
  onCancelar,
}: {
  equipo?: EmpleadoEquipo[];
  onEnviado: () => void;
  onCancelar: () => void;
}) {
  const motivos = useApi<{ id: string; nombre: string }[]>('/checador/motivos-permiso');
  const enviar = useEnviar();

  const [empleadoId, setEmpleadoId] = useState(equipo?.length === 1 ? equipo[0].id : '');
  const [tipo, setTipo] = useState<TipoPase>('salida_sin_regreso');
  const [fecha, setFecha] = useState(hoy());
  const [hora, setHora] = useState('');
  const [horaRegreso, setHoraRegreso] = useState('');
  const [motivoId, setMotivoId] = useState('');
  const [destino, setDestino] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [errores, setErrores] = useState<Errores>({});
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const intermedia = tipo === 'salida_intermedia';

  // Mismas reglas que paseSalidaSchema del cliente web
  function validar(): Errores {
    const e: Errores = {};
    if (equipo && !empleadoId) e.empleadoId = 'Elige al empleado';
    if (!fecha) e.fecha = 'La fecha es obligatoria';
    if (!HORA.test(hora)) e.hora = 'La hora es obligatoria';
    if (intermedia) {
      if (!HORA.test(horaRegreso)) e.horaRegreso = 'La hora de regreso es obligatoria';
      else if (hora && horaRegreso <= hora) e.horaRegreso = 'Debe ser después de la hora de salida';
    }
    if (!destino.trim()) e.destino = 'Indica a dónde vas';
    if (!motivoId) e.motivoId = 'Elige el motivo';
    return e;
  }

  async function pedir() {
    const e = validar();
    setErrores(e);
    if (Object.keys(e).length) return;
    setError(null);
    setEnviando(true);
    try {
      await enviar(equipo ? '/checador/equipo/permisos' : '/checador/permisos', {
        ...(equipo && { empleadoId }),
        fecha,
        tipo,
        hora,
        horaRegreso: intermedia ? horaRegreso : null,
        destino: destino.trim(),
        motivoId,
        observaciones: observaciones.trim() || null,
      });
      onEnviado();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ocurrió un error inesperado');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Tarjeta>
      {equipo && (
        <Opciones
          etiqueta="Empleado"
          opciones={equipo.map((e) => ({ valor: e.id, texto: nombreCompleto(e) }))}
          valor={empleadoId}
          onChange={setEmpleadoId}
          error={errores.empleadoId}
        />
      )}
      <Opciones etiqueta="Tipo" opciones={TIPOS} valor={tipo} onChange={setTipo} />
      <CampoFecha etiqueta="Fecha" valor={fecha} onChange={setFecha} minimo={hoy()} error={errores.fecha} />
      <CampoFecha
        etiqueta={TIPOS_PASE[tipo].hora}
        modo="time"
        valor={hora}
        onChange={setHora}
        error={errores.hora}
      />
      {intermedia && (
        <CampoFecha
          etiqueta="Hora de regreso"
          modo="time"
          valor={horaRegreso}
          onChange={setHoraRegreso}
          error={errores.horaRegreso}
        />
      )}
      {motivos.error ? (
        <Aviso tono="error">{motivos.error}</Aviso>
      ) : (
        <Opciones
          etiqueta="Motivo"
          opciones={(motivos.data ?? []).map((m) => ({ valor: m.id, texto: m.nombre }))}
          valor={motivoId}
          onChange={setMotivoId}
          error={errores.motivoId}
        />
      )}
      <Campo
        etiqueta="Destino"
        placeholder="Ej. Clínica del IMSS"
        maxLength={255}
        value={destino}
        onChangeText={setDestino}
        error={errores.destino}
      />
      <Campo
        etiqueta="Observaciones (opcional)"
        maxLength={500}
        multiline
        value={observaciones}
        onChangeText={setObservaciones}
      />
      <ThemedText type="small" themeColor="textSecondary">
        Queda pendiente hasta que lo autorice un usuario del sistema.
      </ThemedText>
      {error && <Aviso tono="error">{error}</Aviso>}
      <Boton texto="Pedir permiso" onPress={pedir} cargando={enviando} />
      <Boton texto="Cancelar" variante="secundario" onPress={onCancelar} disabled={enviando} />
    </Tarjeta>
  );
}
