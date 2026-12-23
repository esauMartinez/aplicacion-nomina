import { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import { SolicitarPermisoForm } from '@/components/solicitar-permiso-form';
import { ThemedText } from '@/components/themed-text';
import { Aviso, Boton, Insignia, Lista, Pantalla } from '@/components/ui/form';
import { Spacing } from '@/constants/theme';
import { useApi, type MisPermisos, type PermisoChecador, type PermisosDeEquipo } from '@/lib/checador';
import { ESTATUS_PASE, formatFecha, horarioPase, nombreCompleto, TIPOS_PASE } from '@/lib/formato';

function FilaPermiso({ pase, titulo }: { pase: PermisoChecador; titulo?: string }) {
  return (
    <>
      <View style={styles.filaTop}>
        <View style={styles.flex}>
          {titulo && <ThemedText type="smallBold">{titulo}</ThemedText>}
          <ThemedText type={titulo ? 'small' : 'smallBold'}>
            {formatFecha(pase.fecha)} · {horarioPase(pase)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {TIPOS_PASE[pase.tipo].texto} · {pase.motivo.nombre}
          </ThemedText>
          {!titulo && (
            <ThemedText type="small" themeColor="textSecondary">
              {pase.destino}
            </ThemedText>
          )}
        </View>
        <Insignia {...ESTATUS_PASE[pase.estatus]} />
      </View>
      {pase.comentarioAutorizacion && (
        <ThemedText type="small" themeColor="textSecondary" style={styles.comentario}>
          “{pase.comentarioAutorizacion}”
        </ThemedText>
      )}
    </>
  );
}

export default function PermisosScreen() {
  const mios = useApi<MisPermisos>('/checador/permisos');
  const equipo = useApi<PermisosDeEquipo>('/checador/equipo/permisos');
  const [pidiendo, setPidiendo] = useState<'propio' | 'equipo' | null>(null);
  const [enviado, setEnviado] = useState(false);

  function recargar() {
    mios.recargar();
    equipo.recargar();
  }
  function alEnviar() {
    setPidiendo(null);
    setEnviado(true);
    recargar();
  }
  function pedir(quien: 'propio' | 'equipo') {
    setEnviado(false);
    setPidiendo(quien);
  }

  return (
    <Pantalla refreshControl={<RefreshControl refreshing={false} onRefresh={recargar} />}>
      <View style={styles.seccion}>
        <ThemedText type="subtitle" style={styles.titulo}>
          Mis permisos
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          De la última semana en adelante.
        </ThemedText>
      </View>

      {enviado && <Aviso tono="ok">Permiso enviado. Queda pendiente de autorización.</Aviso>}

      {mios.data &&
        (pidiendo === 'propio' ? (
          <SolicitarPermisoForm onEnviado={alEnviar} onCancelar={() => setPidiendo(null)} />
        ) : mios.data.puedePedir ? (
          <Boton texto="Pedir permiso" onPress={() => pedir('propio')} />
        ) : (
          <Aviso tono="neutro">Tu supervisor pide tus permisos.</Aviso>
        ))}

      {mios.error ? (
        <Aviso tono="error">{mios.error}</Aviso>
      ) : mios.cargando && !mios.data ? (
        <ThemedText type="small" themeColor="textSecondary">
          Cargando…
        </ThemedText>
      ) : !mios.data?.permisos.length ? (
        <ThemedText type="small" themeColor="textSecondary">
          No tienes permisos registrados.
        </ThemedText>
      ) : (
        <Lista items={mios.data.permisos} llave={(p) => p.id} render={(p) => <FilaPermiso pase={p} />} />
      )}

      {/* Solo a quien pide los permisos de alguien de su equipo */}
      {!!equipo.data?.equipo.length && (
        <View style={styles.seccion}>
          <ThemedText type="smallBold" style={styles.subtitulo}>
            Permisos de mi equipo
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Tú pides los permisos de estas personas. De la última semana en adelante.
          </ThemedText>
          {pidiendo === 'equipo' ? (
            <SolicitarPermisoForm
              equipo={equipo.data.equipo}
              onEnviado={alEnviar}
              onCancelar={() => setPidiendo(null)}
            />
          ) : (
            <Boton texto="Pedir permiso para mi equipo" onPress={() => pedir('equipo')} />
          )}
          {!equipo.data.permisos.length ? (
            <ThemedText type="small" themeColor="textSecondary">
              Tu equipo no tiene permisos registrados.
            </ThemedText>
          ) : (
            <Lista
              items={equipo.data.permisos}
              llave={(p) => p.id}
              render={(p) => <FilaPermiso pase={p} titulo={nombreCompleto(p.empleado)} />}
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
  filaTop: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
  comentario: { fontStyle: 'italic' },
});
