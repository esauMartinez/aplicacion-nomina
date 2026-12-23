import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { Linking, Modal, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Aviso, Boton } from '@/components/ui/form';
import { Colors, Spacing } from '@/constants/theme';

/**
 * Selfie con la cámara frontal para que RH verifique quién checó.
 * Solo cámara en vivo: no se puede elegir una foto de la galería.
 */
export function SelfieCamara({
  visible,
  onTomada,
  onCancelar,
}: {
  visible: boolean;
  onTomada: (uri: string) => void;
  onCancelar: () => void;
}) {
  const [permiso, pedirPermiso] = useCameraPermissions();
  const camara = useRef<CameraView>(null);
  const [lista, setLista] = useState(false);
  const [tomando, setTomando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function tomar() {
    if (!camara.current || tomando) return;
    setTomando(true);
    setError(null);
    try {
      // Calidad baja: basta para reconocer a la persona y sube rápido
      const foto = await camara.current.takePictureAsync({ quality: 0.4, shutterSound: false });
      onTomada(foto.uri);
    } catch {
      setError('No se pudo tomar la foto. Intenta de nuevo.');
    } finally {
      setTomando(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCancelar} onShow={() => setLista(false)}>
      <SafeAreaView style={styles.pantalla}>
        <ThemedText type="subtitle" style={styles.titulo}>
          Tómate una selfie
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.centro}>
          Se guarda con tu checada para confirmar que eres tú.
        </ThemedText>

        {!permiso ? null : !permiso.granted ? (
          <View style={styles.permiso}>
            <Aviso tono="pendiente">Para checar necesitas permitir el uso de la cámara.</Aviso>
            {permiso.canAskAgain ? (
              <Boton texto="Permitir cámara" onPress={pedirPermiso} />
            ) : (
              <Boton texto="Abrir configuración" onPress={Linking.openSettings} />
            )}
          </View>
        ) : (
          visible && (
            <View style={styles.marco}>
              <CameraView
                ref={camara}
                style={StyleSheet.absoluteFill}
                facing="front"
                mirror
                onCameraReady={() => setLista(true)}
              />
            </View>
          )
        )}

        {error && <Aviso tono="error">{error}</Aviso>}
        <View style={styles.botones}>
          {permiso?.granted && (
            <Boton texto="Tomar foto y checar" onPress={tomar} cargando={tomando} disabled={!lista} />
          )}
          <Boton texto="Cancelar" variante="secundario" onPress={onCancelar} disabled={tomando} />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: Colors.background, padding: Spacing.three, gap: Spacing.three },
  titulo: { fontSize: 28, lineHeight: 34, textAlign: 'center', marginTop: Spacing.three },
  centro: { textAlign: 'center' },
  marco: {
    flex: 1,
    borderRadius: Spacing.three,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  permiso: { flex: 1, justifyContent: 'center', gap: Spacing.three },
  botones: { gap: Spacing.two },
});
