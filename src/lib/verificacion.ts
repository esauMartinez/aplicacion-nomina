import * as LocalAuthentication from 'expo-local-authentication';

/**
 * Huella / Face ID antes de checar. Sin PIN como alternativa: el PIN se presta
 * con el celular. Solo prueba que es alguien registrado en *este* teléfono;
 * junto con el dispositivo único del servidor evita checar con el celular de otro.
 *
 * - 'ok': pasó la biometría
 * - 'sin-biometria': el celular no tiene o no hay huella/rostro registrado (se checa y RH lo ve)
 * - otro texto: falló o se canceló; no se checa
 */
export async function verificarIdentidad(): Promise<'ok' | 'sin-biometria' | { error: string }> {
  const disponible =
    (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync());
  if (!disponible) return 'sin-biometria';

  const resultado = await LocalAuthentication.authenticateAsync({
    promptMessage: 'Confirma que eres tú para checar',
    cancelLabel: 'Cancelar',
    disableDeviceFallback: true,
    fallbackLabel: '', // iOS: oculta "Usar código"
  });
  if (resultado.success) return 'ok';
  const mensajes: Partial<Record<LocalAuthentication.LocalAuthenticationError, string>> = {
    user_cancel: 'Cancelaste la verificación. Para checar confirma tu huella o rostro.',
    system_cancel: 'La verificación se interrumpió. Intenta de nuevo.',
    lockout: 'Demasiados intentos. Desbloquea el teléfono y vuelve a intentar.',
    authentication_failed: 'No se reconoció tu huella o rostro. Intenta de nuevo.',
  };
  return { error: mensajes[resultado.error] ?? 'No se pudo verificar tu identidad. Intenta de nuevo.' };
}
