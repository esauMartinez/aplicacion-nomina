import { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Aviso, Boton, Campo, CampoFecha, Insignia, Lista, Pantalla, Tarjeta } from '@/components/ui/form';
import { Figtree, Spacing } from '@/constants/theme';
import { useApi, useEnviar, type MisVacaciones } from '@/lib/checador';
import { ESTATUS_VACACION, hoy, periodo } from '@/lib/formato';

export default function VacacionesScreen() {
  const { data, error, cargando, recargar } = useApi<MisVacaciones>('/checador/vacaciones');
  const enviar = useEnviar();

  const [abierto, setAbierto] = useState(false);
  const [enviada, setEnviada] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorSolicitud, setErrorSolicitud] = useState<string | null>(null);
  const [fechaInicio, setFechaInicio] = useState('');
  const [fechaFin, setFechaFin] = useState('');
  const [observaciones, setObservaciones] = useState('');

  function abrir() {
    setAbierto(true);
    setEnviada(false);
    setErrorSolicitud(null);
  }

  // Las fechas, el plazo de anticipación y el saldo los valida el servidor
  async function solicitar() {
    if (!fechaInicio || !fechaFin) {
      setErrorSolicitud('Elige las fechas de inicio y fin');
      return;
    }
    if (fechaFin < fechaInicio) {
      setErrorSolicitud('La fecha final no puede ser anterior a la inicial');
      return;
    }
    setErrorSolicitud(null);
    setEnviando(true);
    try {
      await enviar('/checador/vacaciones', {
        fechaInicio,
        fechaFin,
        observaciones: observaciones.trim() || null,
      });
      setFechaInicio('');
      setFechaFin('');
      setObservaciones('');
      setAbierto(false);
      setEnviada(true);
      recargar();
    } catch (e) {
      setErrorSolicitud(e instanceof Error ? e.message : 'Ocurrió un error inesperado');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Pantalla refreshControl={<RefreshControl refreshing={false} onRefresh={recargar} />}>
      <ThemedText type="subtitle" style={styles.titulo}>
        Mis vacaciones
      </ThemedText>

      {error ? (
        <Aviso tono="error">{error}</Aviso>
      ) : cargando && !data ? (
        <ThemedText type="small" themeColor="textSecondary">
          Cargando…
        </ThemedText>
      ) : (
        data && (
          <>
            <Tarjeta style={styles.saldo}>
              <ThemedText style={styles.dias}>{data.saldo.disponibles}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary" style={styles.centro}>
                {data.saldo.disponibles === 1 ? 'día disponible' : 'días disponibles'}
              </ThemedText>
              {!abierto && <Boton texto="Solicitar vacaciones" onPress={abrir} />}
            </Tarjeta>

            {abierto ? (
              <Tarjeta>
                <CampoFecha etiqueta="Del" valor={fechaInicio} onChange={setFechaInicio} minimo={hoy()} />
                <CampoFecha
                  etiqueta="Al"
                  valor={fechaFin}
                  onChange={setFechaFin}
                  minimo={fechaInicio || hoy()}
                />
                <Campo
                  etiqueta="Comentarios (opcional)"
                  multiline
                  maxLength={500}
                  value={observaciones}
                  onChangeText={setObservaciones}
                />
                {errorSolicitud && <Aviso tono="error">{errorSolicitud}</Aviso>}
                <Boton texto="Enviar solicitud" onPress={solicitar} cargando={enviando} />
                <Boton
                  texto="Cancelar"
                  variante="secundario"
                  onPress={() => setAbierto(false)}
                  disabled={enviando}
                />
              </Tarjeta>
            ) : (
              enviada && <Aviso tono="ok">Solicitud enviada. Queda pendiente de autorización.</Aviso>
            )}

            <View style={styles.seccion}>
              <ThemedText type="smallBold">Mis solicitudes</ThemedText>
              {!data.vacaciones.length ? (
                <ThemedText type="small" themeColor="textSecondary">
                  No has solicitado vacaciones.
                </ThemedText>
              ) : (
                <Lista
                  items={data.vacaciones}
                  llave={(v) => v.id}
                  render={(v) => (
                    <>
                      <View style={styles.fila}>
                        <View style={styles.flex}>
                          <ThemedText type="smallBold">{periodo(v.fechaInicio, v.fechaFin)}</ThemedText>
                          <ThemedText type="small" themeColor="textSecondary">
                            {v.dias} {v.dias === 1 ? 'día' : 'días'}
                          </ThemedText>
                        </View>
                        <Insignia {...ESTATUS_VACACION[v.estatus]} />
                      </View>
                      {v.comentarioAutorizacion && (
                        <ThemedText type="small" themeColor="textSecondary" style={styles.comentario}>
                          “{v.comentarioAutorizacion}”
                        </ThemedText>
                      )}
                    </>
                  )}
                />
              )}
            </View>
          </>
        )
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  titulo: { fontSize: 28, lineHeight: 34 },
  saldo: { paddingVertical: Spacing.four },
  dias: { fontSize: 48, lineHeight: 56, fontFamily: Figtree.bold, letterSpacing: -1.4, textAlign: 'center' },
  centro: { textAlign: 'center', marginTop: -Spacing.two },
  seccion: { gap: Spacing.two },
  fila: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
  comentario: { fontStyle: 'italic' },
});
