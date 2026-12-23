import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState, type PropsWithChildren, type ReactNode, type Ref } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type RefreshControlProps,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Colors, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatFecha, isoFecha, isoHora, type Tono } from '@/lib/formato';

/** Pantalla con scroll, márgenes y pull-to-refresh */
export function Pantalla({
  children,
  refreshControl,
}: PropsWithChildren<{ refreshControl?: React.ReactElement<RefreshControlProps> }>) {
  return (
    <ThemedView style={styles.pantalla}>
      <SafeAreaView edges={['top']} style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.contenido}
          keyboardShouldPersistTaps="handled"
          refreshControl={refreshControl}>
          {children}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

export function Tarjeta({ children, style }: PropsWithChildren<{ style?: object }>) {
  return (
    <ThemedView type="backgroundElement" style={[styles.tarjeta, { borderColor: Colors.line }, style]}>
      {children}
    </ThemedView>
  );
}

export function Boton({
  texto,
  onPress,
  cargando,
  disabled,
  variante = 'primario',
}: {
  texto: string;
  onPress: () => void;
  cargando?: boolean;
  disabled?: boolean;
  variante?: 'primario' | 'secundario';
}) {
  const theme = useTheme();
  const primario = variante === 'primario';
  const inactivo = disabled || cargando;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactivo}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactivo, busy: cargando }}
      style={({ pressed }) => [
        styles.boton,
        primario
          ? { backgroundColor: theme.accent }
          : { backgroundColor: theme.backgroundElement, borderWidth: 1, borderColor: theme.border },
        (pressed || inactivo) && styles.atenuado,
      ]}>
      {cargando ? (
        <ActivityIndicator color={primario ? '#fff' : theme.label} />
      ) : (
        <ThemedText type="smallBold" style={{ color: primario ? '#fff' : theme.label }}>
          {texto}
        </ThemedText>
      )}
    </Pressable>
  );
}

export function Etiqueta({ children }: PropsWithChildren) {
  return (
    <ThemedText type="small" themeColor="label">
      {children}
    </ThemedText>
  );
}

/** Input con etiqueta; `accesorio` va dentro, a la derecha (p. ej. mostrar contraseña) */
export function Campo({
  etiqueta,
  error,
  accesorio,
  ref,
  onFocus,
  onBlur,
  ...props
}: TextInputProps & {
  etiqueta: string;
  error?: string | null;
  accesorio?: ReactNode;
  ref?: Ref<TextInputInstance>;
}) {
  const theme = useTheme();
  const [enfocado, setEnfocado] = useState(false);
  // Como en la web: borde verde y un halo suave al enfocar; rojo con error
  const borde = error ? theme.errorText : enfocado ? theme.accent : theme.border;
  return (
    <View style={styles.campo}>
      <Etiqueta>{etiqueta}</Etiqueta>
      <View
        style={[
          styles.inputMarco,
          { backgroundColor: theme.backgroundElement, borderColor: borde },
          enfocado && { boxShadow: `0 0 0 3px ${error ? 'rgba(185,28,28,0.15)' : 'rgba(29,111,66,0.15)'}` },
        ]}>
        <TextInput
          ref={ref}
          placeholderTextColor={theme.textSecondary}
          accessibilityLabel={etiqueta}
          selectionColor={theme.accent}
          cursorColor={theme.accent}
          onFocus={(e) => {
            setEnfocado(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setEnfocado(false);
            onBlur?.(e);
          }}
          {...props}
          style={[styles.inputTexto, { color: theme.text }]}
        />
        {accesorio}
      </View>
      {error && <TextoError>{error}</TextoError>}
    </View>
  );
}

/** Selección única como lista de opciones tocables (sustituye al <select> de la web) */
export function Opciones<T extends string>({
  etiqueta,
  opciones,
  valor,
  onChange,
  error,
}: {
  etiqueta: string;
  opciones: { valor: T; texto: string; descripcion?: string }[];
  valor: T | '';
  onChange: (v: T) => void;
  error?: string | null;
}) {
  const theme = useTheme();
  return (
    <View style={styles.campo} accessibilityRole="radiogroup" accessibilityLabel={etiqueta}>
      <Etiqueta>{etiqueta}</Etiqueta>
      {opciones.map((o) => {
        const activa = o.valor === valor;
        return (
          <Pressable
            key={o.valor}
            onPress={() => onChange(o.valor)}
            accessibilityRole="radio"
            accessibilityState={{ checked: activa }}
            style={[
              styles.opcion,
              activa
                ? { backgroundColor: theme.accentWash, borderColor: theme.accent }
                : { backgroundColor: theme.backgroundElement, borderColor: theme.border },
            ]}>
            <ThemedText type="small">{o.texto}</ThemedText>
            {o.descripcion && (
              <ThemedText type="small" themeColor="textSecondary">
                {o.descripcion}
              </ThemedText>
            )}
          </Pressable>
        );
      })}
      {error && <TextoError>{error}</TextoError>}
    </View>
  );
}

/** Fecha (YYYY-MM-DD) u hora (HH:mm) con el selector nativo */
export function CampoFecha({
  etiqueta,
  valor,
  onChange,
  modo = 'date',
  minimo,
  error,
}: {
  etiqueta: string;
  valor: string;
  onChange: (v: string) => void;
  modo?: 'date' | 'time';
  minimo?: string;
  error?: string | null;
}) {
  const theme = useTheme();
  const [abierto, setAbierto] = useState(false);
  const fecha = aDate(valor, modo);
  const elegir = (d: Date) => onChange(modo === 'date' ? isoFecha(d) : isoHora(d));
  const minimumDate = minimo ? aDate(minimo, 'date') : undefined;

  return (
    <View style={styles.campo}>
      <Etiqueta>{etiqueta}</Etiqueta>
      {Platform.OS === 'ios' ? (
        // En iOS el selector compacto ya es un botón que abre el calendario
        <DateTimePicker
          value={fecha}
          mode={modo}
          display="compact"
          minimumDate={minimumDate}
          locale="es-MX"
          onValueChange={(_, d) => elegir(d)}
          style={styles.pickerIos}
        />
      ) : (
        <>
          <Pressable
            onPress={() => setAbierto(true)}
            accessibilityRole="button"
            accessibilityLabel={etiqueta}
            style={[styles.input, { backgroundColor: theme.backgroundElement, borderColor: theme.border }]}>
            <ThemedText themeColor={valor ? 'text' : 'textSecondary'}>
              {valor ? (modo === 'date' ? formatFecha(valor) : valor) : 'Elegir'}
            </ThemedText>
          </Pressable>
          {abierto && (
            <DateTimePicker
              value={fecha}
              mode={modo}
              presentation="dialog"
              is24Hour
              minimumDate={minimumDate}
              onValueChange={(_, d) => {
                setAbierto(false);
                elegir(d);
              }}
              onDismiss={() => setAbierto(false)}
            />
          )}
        </>
      )}
      {error && <TextoError>{error}</TextoError>}
    </View>
  );
}

function aDate(valor: string, modo: 'date' | 'time') {
  const d = new Date();
  if (!valor) return d;
  if (modo === 'date') {
    const [a, m, dia] = valor.split('-').map(Number);
    return new Date(a, m - 1, dia);
  }
  const [h, min] = valor.split(':').map(Number);
  d.setHours(h, min, 0, 0);
  return d;
}

export function Insignia({ texto, tono }: { texto: string; tono: Tono }) {
  const theme = useTheme();
  const colores = {
    ok: [theme.okBg, theme.okText],
    pendiente: [theme.pendienteBg, theme.pendienteText],
    error: [theme.errorBg, theme.errorText],
    neutro: [theme.backgroundSelected, theme.textSecondary],
  }[tono];
  return (
    <View style={[styles.insignia, { backgroundColor: colores[0] }]}>
      <ThemedText type="small" style={{ color: colores[1], fontSize: 12, lineHeight: 16 }}>
        {texto}
      </ThemedText>
    </View>
  );
}

/** Mensaje en caja de color; los de error se anuncian al lector de pantalla */
export function Aviso({ tono, children }: { tono: Tono; children: ReactNode }) {
  const theme = useTheme();
  const [fondo, color] = {
    ok: [theme.okBg, theme.okText],
    pendiente: [theme.pendienteBg, theme.pendienteText],
    error: [theme.errorBg, theme.errorText],
    neutro: [theme.backgroundSelected, theme.textSecondary],
  }[tono];
  return (
    <View
      style={[styles.aviso, { backgroundColor: fondo }]}
      accessibilityLiveRegion="polite"
      accessibilityRole={tono === 'error' ? 'alert' : undefined}>
      <ThemedText type="small" style={{ color }}>
        {children}
      </ThemedText>
    </View>
  );
}

export function TextoError({ children }: PropsWithChildren) {
  const theme = useTheme();
  return (
    <ThemedText type="small" style={{ color: theme.errorText }} accessibilityRole="alert">
      {children}
    </ThemedText>
  );
}

/** Lista con separadores dentro de una tarjeta */
export function Lista<T>({
  items,
  llave,
  render,
}: {
  items: T[];
  llave: (item: T) => string;
  render: (item: T) => ReactNode;
}) {
  const theme = useTheme();
  return (
    <Tarjeta style={styles.lista}>
      {items.map((item, i) => (
        <View
          key={llave(item)}
          style={[
            styles.fila,
            i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.line },
          ]}>
          {render(item)}
        </View>
      ))}
    </Tarjeta>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pantalla: { flex: 1 },
  contenido: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    padding: Spacing.three,
    paddingBottom: BottomTabInset + Spacing.four,
    gap: Spacing.four,
  },
  tarjeta: { borderRadius: Spacing.two, borderWidth: 1, padding: Spacing.three, gap: Spacing.three },
  boton: {
    minHeight: 48,
    borderRadius: Spacing.two,
    paddingHorizontal: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputMarco: {
    minHeight: 48,
    borderRadius: Spacing.two,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputTexto: {
    flex: 1,
    alignSelf: 'stretch',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
  },
  atenuado: { opacity: 0.6 },
  campo: { gap: Spacing.one },
  input: {
    minHeight: 48,
    borderRadius: Spacing.two,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    fontSize: 16,
    justifyContent: 'center',
  },
  pickerIos: { alignSelf: 'flex-start' },
  opcion: { borderRadius: Spacing.two, borderWidth: 1, padding: Spacing.three },
  insignia: {
    borderRadius: 999,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    alignSelf: 'flex-start',
  },
  aviso: { borderRadius: Spacing.two, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two },
  lista: { padding: 0, gap: 0 },
  fila: { paddingHorizontal: Spacing.three, paddingVertical: Spacing.three, gap: Spacing.one },
});
