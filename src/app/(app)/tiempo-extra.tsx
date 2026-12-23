import { useState } from 'react';
import { Alert, RefreshControl, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Aviso, Boton, Campo, CampoFecha, Insignia, Lista, Pantalla } from '@/components/ui/form';
import { Spacing } from '@/constants/theme';
import {
  useApi,
  useEnviar,
  type DecisionTiempoExtra,
  type MiTiempoExtra,
  type TiempoExtraDeEquipo,
  type TiempoExtraEquipo,
} from '@/lib/checador';
import { formatFecha, formatMinutos, hoy, nombreCompleto } from '@/lib/formato';

/** La decisión del supervisor es definitiva: se confirma antes de enviarla */
const AVISO =
  'Una vez enviada no podrás cambiarla. Solo un usuario del sistema con el permiso de autorizar tiempo extra podrá modificarla.';

const llave = (d: TiempoExtraEquipo) => `${d.empleado.id}:${d.fecha}`;

export default function TiempoExtraScreen() {
  const mio = useApi<MiTiempoExtra[]>('/checador/tiempo-extra');
  const equipo = useApi<TiempoExtraDeEquipo>('/checador/equipo/tiempo-extra');
  const enviar = useEnviar();

  // Lo que el supervisor escribe, por persona (previa) o por día (posterior)
  const [fechas, setFechas] = useState<Record<string, string>>({});
  const [horas, setHoras] = useState<Record<string, string>>({});
  const [minutos, setMinutos] = useState<Record<string, string>>({});
  const [decidiendo, setDecidiendo] = useState<string | null>(null);
  const [errores, setErrores] = useState<Record<string, string>>({});

  function recargar() {
    mio.recargar();
    equipo.recargar();
  }

  function confirmar(id: string, titulo: string, boton: string, decision: DecisionTiempoExtra) {
    Alert.alert(titulo, AVISO, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: boton,
        style: decision.estatus === 'rechazado' ? 'destructive' : 'default',
        onPress: async () => {
          setDecidiendo(id);
          setErrores(({ [id]: _, ...resto }) => resto);
          try {
            await enviar('/checador/equipo/tiempo-extra', decision, 'PUT');
            equipo.recargar();
          } catch (e) {
            setErrores((r) => ({ ...r, [id]: e instanceof Error ? e.message : 'Ocurrió un error inesperado' }));
          } finally {
            setDecidiendo(null);
          }
        },
      },
    ]);
  }

  const datos = equipo.data;
  const previa = datos?.metodo === 'previa';
  const dias = datos?.dias ?? [];

  return (
    <Pantalla refreshControl={<RefreshControl refreshing={false} onRefresh={recargar} />}>
      <View style={styles.seccion}>
        <ThemedText type="subtitle" style={styles.titulo}>
          Mi tiempo extra
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          Lo que te autorizaron de hoy en adelante.
        </ThemedText>
      </View>

      {mio.error ? (
        <Aviso tono="error">{mio.error}</Aviso>
      ) : mio.cargando && !mio.data ? (
        <ThemedText type="small" themeColor="textSecondary">
          Cargando…
        </ThemedText>
      ) : !mio.data?.length ? (
        <ThemedText type="small" themeColor="textSecondary">
          No tienes tiempo extra autorizado.
        </ThemedText>
      ) : (
        <Lista
          items={mio.data}
          llave={(t) => t.fecha}
          render={(t) => (
            <View style={styles.fila}>
              <ThemedText type="smallBold" style={styles.flex}>
                {t.fecha === hoy() ? 'Hoy' : formatFecha(t.fecha)}
              </ThemedText>
              <Insignia tono="ok" texto={`${formatMinutos(t.minutosAutorizados ?? 0)} autorizado`} />
            </View>
          )}
        />
      )}

      {/* Solo a quien supervisa a alguien */}
      {previa && !!datos.equipo.length && (
        <View style={styles.seccion}>
          <ThemedText type="smallBold" style={styles.subtitulo}>
            Tiempo extra de mi equipo
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Autoriza antes cuánto tiempo extra puede trabajar cada persona. Cuenta lo menor entre lo
            autorizado y lo checado.
          </ThemedText>
          <Aviso tono="pendiente">
            Lo que autorices no se podrá cambiar desde aquí. Solo un usuario del sistema con el permiso
            de autorizar tiempo extra podrá modificarlo.
          </Aviso>
          <Lista
            items={datos.equipo}
            llave={(e) => e.id}
            render={(e) => {
              const fecha = fechas[e.id] ?? hoy();
              const h = Number(horas[e.id] ?? '1');
              const valido = !!fecha && h > 0 && h <= 12;
              return (
                <View style={styles.formulario}>
                  <ThemedText type="smallBold">{nombreCompleto(e)}</ThemedText>
                  <CampoFecha
                    etiqueta="Fecha"
                    valor={fecha}
                    minimo={hoy()}
                    onChange={(v) => setFechas((r) => ({ ...r, [e.id]: v }))}
                  />
                  <Campo
                    etiqueta="Horas a autorizar"
                    keyboardType="decimal-pad"
                    value={horas[e.id] ?? '1'}
                    onChangeText={(v) => setHoras((r) => ({ ...r, [e.id]: v.replace(',', '.') }))}
                    error={valido ? null : 'Entre 0.5 y 12 horas'}
                  />
                  <Boton
                    texto="Autorizar"
                    cargando={decidiendo === e.id}
                    disabled={!valido}
                    onPress={() => {
                      const min = Math.round(h * 60);
                      confirmar(e.id, `¿Autorizar ${formatMinutos(min)} el ${formatFecha(fecha)}?`, 'Autorizar', {
                        empleadoId: e.id,
                        fecha,
                        estatus: 'autorizado',
                        minutosAutorizados: min,
                      });
                    }}
                  />
                  {errores[e.id] && <Aviso tono="error">{errores[e.id]}</Aviso>}
                </View>
              );
            }}
          />
          {!!dias.length && (
            <>
              <ThemedText type="smallBold">Autorizado</ThemedText>
              <Lista
                items={dias}
                llave={llave}
                render={(d) => (
                  <>
                    <ThemedText type="smallBold">{nombreCompleto(d.empleado)}</ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {formatFecha(d.fecha)} · {formatMinutos(d.extra?.minutosAutorizados ?? 0)}
                    </ThemedText>
                  </>
                )}
              />
            </>
          )}
        </View>
      )}

      {!previa && (!!dias.length || !!equipo.error) && (
        <View style={styles.seccion}>
          <ThemedText type="smallBold" style={styles.subtitulo}>
            Tiempo extra de mi equipo
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            De esta semana y la anterior. Solo cuenta lo que autorices.
          </ThemedText>
          <Aviso tono="pendiente">
            Lo que decidas no se podrá cambiar desde aquí. Solo un usuario del sistema con el permiso de
            autorizar tiempo extra podrá modificarlo.
          </Aviso>
          {equipo.error ? (
            <Aviso tono="error">{equipo.error}</Aviso>
          ) : (
            <Lista
              items={dias}
              llave={llave}
              render={(d) => {
                const id = llave(d);
                const min = Number(minutos[id] ?? String(d.extra?.minutosAutorizados ?? d.minutosExtra));
                const valido = Number.isInteger(min) && min >= 1 && min <= d.minutosExtra;
                return (
                  <View style={styles.formulario}>
                    <View style={styles.fila}>
                      <View style={styles.flex}>
                        <ThemedText type="smallBold">{nombreCompleto(d.empleado)}</ThemedText>
                        <ThemedText type="small" themeColor="textSecondary">
                          {formatFecha(d.fecha)} · Salió {d.salida?.slice(11, 16)} (sale {d.salidaEsperada})
                        </ThemedText>
                      </View>
                      {!d.extra ? (
                        <Insignia tono="pendiente" texto={`${d.minutosExtra} min por autorizar`} />
                      ) : d.extra.estatus === 'autorizado' ? (
                        <Insignia
                          tono="ok"
                          texto={`${d.extra.minutosAutorizados ?? d.minutosExtra} min autorizados`}
                        />
                      ) : (
                        <Insignia tono="neutro" texto="Rechazado" />
                      )}
                    </View>
                    {!d.extra && (
                      <>
                        <Campo
                          etiqueta="Minutos a autorizar"
                          keyboardType="number-pad"
                          value={minutos[id] ?? String(d.minutosExtra)}
                          onChangeText={(v) => setMinutos((r) => ({ ...r, [id]: v }))}
                          error={valido ? null : `Entre 1 y ${d.minutosExtra} minutos`}
                        />
                        <Boton
                          texto="Autorizar"
                          cargando={decidiendo === id}
                          disabled={!valido}
                          onPress={() =>
                            confirmar(
                              id,
                              `¿Autorizar ${formatMinutos(min)} a ${nombreCompleto(d.empleado)}?`,
                              'Autorizar',
                              { empleadoId: d.empleado.id, fecha: d.fecha, estatus: 'autorizado', minutosAutorizados: min },
                            )
                          }
                        />
                        <Boton
                          texto="Rechazar"
                          variante="secundario"
                          disabled={decidiendo === id}
                          onPress={() =>
                            confirmar(id, `¿Rechazar el tiempo extra de ${nombreCompleto(d.empleado)}?`, 'Rechazar', {
                              empleadoId: d.empleado.id,
                              fecha: d.fecha,
                              estatus: 'rechazado',
                            })
                          }
                        />
                      </>
                    )}
                    {errores[id] && <Aviso tono="error">{errores[id]}</Aviso>}
                  </View>
                );
              }}
            />
          )}
        </View>
      )}
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  seccion: { gap: Spacing.two },
  titulo: { fontSize: 28, lineHeight: 34 },
  subtitulo: { fontSize: 18, lineHeight: 24, marginTop: Spacing.three },
  fila: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
  formulario: { gap: Spacing.two },
});
