import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { SymbolView } from 'expo-symbols';
import { useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  type TextInputInstance,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, { Easing, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Aviso, Boton, Campo } from '@/components/ui/form';
import { Colors, Figtree, Spacing } from '@/constants/theme';
import { useSession } from '@/lib/session';

const VERDE = Colors.accent; // brand-600
const VERDE_TINTE = '#dcf0e3'; // brand-100: texto secundario sobre el verde (5.2:1)
const RENGLON = 40;

/**
 * Papel contable del login web (AuthLayout.vue): renglones horizontales y la
 * línea de margen, desvanecidos hacia arriba y hacia abajo.
 */
function PapelContable({ alto }: { alto: number }) {
  const renglones = Math.ceil(alto / RENGLON);
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {Array.from({ length: renglones }, (_, i) => {
        const y = (i + 1) * RENGLON - 1;
        // 0 en los bordes, pleno entre el 30 % y el 70 % de la altura
        const t = y / alto;
        const fade = Math.min(1, Math.max(0, Math.min(t / 0.3, (1 - t) / 0.3)));
        return (
          <View
            key={i}
            style={[styles.renglon, { top: y, backgroundColor: `rgba(255,255,255,${0.1 * fade})` }]}
          />
        );
      })}
      <View style={styles.margen} />
    </View>
  );
}

export default function LoginScreen() {
  const { signIn } = useSession();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const altoPanel = Math.max(300, height * 0.44);

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [verPassword, setVerPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const campoPassword = useRef<TextInputInstance>(null);

  async function entrar() {
    if (!username.trim() || !password) {
      setError('Escribe tu usuario y contraseña.');
      return;
    }
    setError(null);
    setEnviando(true);
    try {
      await signIn(username.trim(), password);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ocurrió un error inesperado.');
      setEnviando(false);
    }
  }

  return (
    // Android es edge-to-edge: sin behavior el teclado tapa los campos
    <KeyboardAvoidingView style={styles.raiz} behavior="padding">
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        bounces={false}>
        <View style={[styles.panel, { minHeight: altoPanel, paddingTop: insets.top + Spacing.four }]}>
          <PapelContable alto={altoPanel} />
          <Image
            source={require('@/assets/images/resplandor-verde.svg')}
            style={styles.resplandor}
            contentFit="contain"
            accessible={false}
          />

          <View style={styles.marca}>
            <Image
              source={require('@/assets/images/logo-inverso.svg')}
              style={styles.logo}
              accessible={false}
            />
            <Text style={styles.marcaTexto}>Nómina</Text>
          </View>

          <View style={styles.presentacion}>
            <Text style={styles.titular} accessibilityRole="header">
              Tu checada,{'\n'}en orden.
            </Text>
            <Text style={styles.bajada}>
              Checa desde tu celular y consulta tus permisos, vacaciones y tiempo extra.
            </Text>
          </View>
        </View>

        <Animated.View
          entering={FadeInDown.duration(550).easing(Easing.out(Easing.exp))}
          style={[styles.hoja, { paddingBottom: insets.bottom + Spacing.four }]}>
          <View style={styles.encabezado}>
            <Text style={styles.tituloHoja}>Iniciar sesión</Text>
            <Text style={styles.ayuda}>Entra con el usuario y la contraseña de tu acceso al checador.</Text>
          </View>

          <View style={styles.campos}>
            <Campo
              etiqueta="Usuario"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              textContentType="username"
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => campoPassword.current?.focus()}
              value={username}
              onChangeText={setUsername}
            />
            <Campo
              ref={campoPassword}
              etiqueta="Contraseña"
              secureTextEntry={!verPassword}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="current-password"
              textContentType="password"
              returnKeyType="go"
              onSubmitEditing={entrar}
              value={password}
              onChangeText={setPassword}
              accesorio={
                <Pressable
                  onPress={() => setVerPassword((v) => !v)}
                  accessibilityRole="button"
                  accessibilityLabel={verPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  accessibilityState={{ selected: verPassword }}
                  hitSlop={8}
                  style={({ pressed }) => [styles.ojo, pressed && styles.presionado]}>
                  <SymbolView
                    name={
                      verPassword
                        ? { ios: 'eye.slash', android: 'visibility_off', web: 'visibility_off' }
                        : { ios: 'eye', android: 'visibility', web: 'visibility' }
                    }
                    size={20}
                    tintColor={Colors.textSecondary}
                  />
                </Pressable>
              }
            />
          </View>

          {error && <Aviso tono="error">{error}</Aviso>}
          <Boton texto="Entrar" onPress={entrar} cargando={enviando} />

          <Text style={styles.pie}>© {new Date().getFullYear()} Sistema de Nómina</Text>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  raiz: { flex: 1, backgroundColor: VERDE },
  scroll: { flexGrow: 1 },

  panel: {
    flexGrow: 1,
    backgroundColor: VERDE,
    paddingHorizontal: Spacing.four,
    paddingBottom: Spacing.six,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  renglon: { position: 'absolute', left: 0, right: 0, height: StyleSheet.hairlineWidth },
  margen: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 28,
    width: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  resplandor: { position: 'absolute', right: -160, bottom: -170, width: 400, height: 400 },
  marca: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 36, height: 36 },
  marcaTexto: { fontFamily: Figtree.bold, fontSize: 16, color: '#fff', letterSpacing: -0.2 },
  presentacion: { gap: Spacing.three, marginTop: Spacing.five },
  titular: {
    fontFamily: Figtree.bold,
    fontSize: 42,
    lineHeight: 44,
    letterSpacing: -1.3,
    color: '#fff',
  },
  bajada: {
    fontFamily: Figtree.regular,
    fontSize: 16,
    lineHeight: 24,
    color: VERDE_TINTE,
    maxWidth: 340,
  },

  // Hoja blanca sobre el escritorio verde, como las hojas de la web sobre el papel gris
  hoja: {
    backgroundColor: Colors.backgroundElement,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -Spacing.four,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.five,
    gap: Spacing.four,
    boxShadow: '0 -8px 24px rgba(17,59,37,0.18)',
  },
  encabezado: { gap: Spacing.one },
  tituloHoja: { fontFamily: Figtree.semibold, fontSize: 24, lineHeight: 32, color: Colors.text },
  ayuda: { fontFamily: Figtree.regular, fontSize: 15, lineHeight: 22, color: Colors.textSecondary },
  campos: { gap: Spacing.three },
  ojo: { width: 48, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  presionado: { opacity: 0.5 },
  pie: {
    fontFamily: Figtree.regular,
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: Spacing.two,
  },
});
