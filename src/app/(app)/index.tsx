import { File } from 'expo-file-system';
import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { SelfieCamara } from '@/components/selfie-camara';
import { ThemedText } from '@/components/themed-text';
import { Aviso, Boton, Lista, Pantalla, Tarjeta } from '@/components/ui/form';
import { Figtree, Spacing } from '@/constants/theme';
import { dispositivo, useApi, useEnviar, type ChecadaHoy } from '@/lib/checador';
import { horaDe, nombreCompleto } from '@/lib/formato';
import { useSession } from '@/lib/session';
import { verificarIdentidad } from '@/lib/verificacion';

type Estado = 'listo' | 'verificando' | 'ubicando' | 'registrando';

const TEXTO_BOTON: Record<Estado, string> = {
  listo: 'Checar',
  verificando: 'Verificando…',
  ubicando: 'Obteniendo ubicación…',
  registrando: 'Registrando…',
};

export default function ChecadorScreen() {
  const { me, signOut } = useSession();
  const empleado = me!.empleado!;
  const pideSelfie = me!.opciones.selfie;
  const hoy = useApi<ChecadaHoy[]>('/checador/hoy');
  const enviar = useEnviar();

  // Reloj en vivo (solo de referencia: la hora que cuenta es la del servidor)
  const [ahora, setAhora] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setAhora(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const [estado, setEstado] = useState<Estado>('listo');
  const [error, setError] = useState<string | null>(null);
  const [permisoBloqueado, setPermisoBloqueado] = useState(false);
  const [ultima, setUltima] = useState<string | null>(null);
  const [camaraAbierta, setCamaraAbierta] = useState(false);
  // Resultado de la huella/Face ID mientras se toma la selfie
  const biometria = useRef(false);

  /** Paso 1: huella/Face ID; paso 2: selfie (abre la cámara) si la empresa la pide */
  async function checar() {
    setError(null);
    setUltima(null);
    setEstado('verificando');
    try {
      const verificacion = await verificarIdentidad();
      if (typeof verificacion === 'object') {
        setError(verificacion.error);
        return;
      }
      biometria.current = verificacion === 'ok';
      if (!pideSelfie) return await registrar();
      setCamaraAbierta(true);
    } catch {
      setError('No se pudo verificar tu identidad. Intenta de nuevo.');
    } finally {
      setEstado('listo');
    }
  }

  /** Paso 3: ubicación y envío (con la selfie, si se tomó) */
  async function registrar(selfie?: string) {
    setCamaraAbierta(false);
    setEstado('ubicando');
    try {
      const permiso = await Location.requestForegroundPermissionsAsync();
      if (!permiso.granted) {
        setPermisoBloqueado(!permiso.canAskAgain);
        setError('Activa el permiso de ubicación para poder checar.');
        return;
      }
      setPermisoBloqueado(false);
      if (!(await Location.hasServicesEnabledAsync())) {
        setError('Enciende el GPS del teléfono para poder checar.');
        return;
      }
      let coords;
      try {
        ({ coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }));
      } catch {
        setError('No se pudo obtener tu ubicación. Revisa que el GPS esté encendido.');
        return;
      }

      setEstado('registrando');
      const { dispositivoId, dispositivoNombre } = await dispositivo();
      // Multipart: los campos van como texto y el servidor los convierte
      const datos = new FormData();
      datos.append('latitud', String(coords.latitude));
      datos.append('longitud', String(coords.longitude));
      datos.append('precision', String(coords.accuracy ?? 0));
      datos.append('dispositivoId', dispositivoId);
      datos.append('dispositivoNombre', dispositivoNombre);
      datos.append('biometria', String(biometria.current));
      // El fetch de Expo (SDK 58) no acepta { uri, name, type } de React Native: pide un Blob/File
      if (selfie) datos.append('selfie', new File(selfie), 'selfie.jpg');
      const { fecha } = (await enviar('/checador', datos)) as { fecha: string };
      setUltima(horaDe(fecha));
      hoy.recargar();
    } catch (e) {
      // Fuera de la geocerca, otro dispositivo, sin conexión… el mensaje viene del servidor
      setError(e instanceof Error ? e.message : 'Ocurrió un error inesperado');
    } finally {
      setEstado('listo');
    }
  }

  return (
    <Pantalla refreshControl={<RefreshControl refreshing={false} onRefresh={hoy.recargar} />}>
      <View style={styles.encabezado}>
        <View style={styles.flex}>
          <ThemedText type="small" themeColor="textSecondary">
            Hola,
          </ThemedText>
          <ThemedText type="subtitle" style={styles.nombre}>
            {nombreCompleto(empleado)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            Empleado {empleado.numeroEmpleado}
            {me!.empresaActiva && ` · ${me!.empresaActiva.razonSocial}`}
          </ThemedText>
        </View>
        <Pressable onPress={signOut} accessibilityRole="button" hitSlop={12}>
          <ThemedText type="small" themeColor="textSecondary">
            Cerrar sesión
          </ThemedText>
        </Pressable>
      </View>

      <Tarjeta style={styles.reloj}>
        <ThemedText style={styles.hora}>
          {ahora.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.fecha}>
          {ahora.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })}
        </ThemedText>
        <Boton
          texto={TEXTO_BOTON[estado]}
          onPress={checar}
          cargando={estado !== 'listo' || camaraAbierta}
        />
        <ThemedText type="small" themeColor="textSecondary" style={styles.centro}>
          Al checar confirmas tu huella o rostro{pideSelfie && ' y te tomas una selfie'}.
        </ThemedText>
        {error && (
          <Aviso tono="error">
            {error}
            {permisoBloqueado && ' Ábrelo en Configuración › Ubicación.'}
          </Aviso>
        )}
        {permisoBloqueado && <Boton texto="Abrir configuración" variante="secundario" onPress={Linking.openSettings} />}
        {!error && ultima && <Aviso tono="ok">Checada registrada a las {ultima}.</Aviso>}
      </Tarjeta>

      <SelfieCamara visible={camaraAbierta} onTomada={registrar} onCancelar={() => setCamaraAbierta(false)} />

      <View style={styles.seccion}>
        <ThemedText type="smallBold">Checadas de hoy</ThemedText>
        {hoy.error ? (
          <Aviso tono="error">{hoy.error}</Aviso>
        ) : hoy.cargando && !hoy.data ? (
          <ThemedText type="small" themeColor="textSecondary">
            Cargando…
          </ThemedText>
        ) : !hoy.data?.length ? (
          <ThemedText type="small" themeColor="textSecondary">
            Aún no tienes checadas hoy.
          </ThemedText>
        ) : (
          <Lista
            items={hoy.data}
            llave={(c) => c.fecha + c.origen}
            render={(c) => (
              <View style={styles.checada}>
                <ThemedText type="smallBold" style={styles.tabular}>
                  {horaDe(c.fecha)}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {c.origen === 'movil' ? 'Celular' : 'Reloj'}
                </ThemedText>
              </View>
            )}
          />
        )}
      </View>
    </Pantalla>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  encabezado: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.three },
  nombre: { fontSize: 24, lineHeight: 30 },
  reloj: { alignItems: 'stretch', paddingVertical: Spacing.four },
  hora: { fontSize: 48, lineHeight: 56, fontFamily: Figtree.bold, letterSpacing: -1.4, textAlign: 'center', fontVariant: ['tabular-nums'] },
  centro: { textAlign: 'center' },
  fecha: { textAlign: 'center', textTransform: 'capitalize', marginTop: -Spacing.two },
  seccion: { gap: Spacing.two },
  checada: { flexDirection: 'row', justifyContent: 'space-between' },
  tabular: { fontVariant: ['tabular-nums'] },
});
