import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { api } from './api';

// Los avisos también se muestran con la app abierta
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/** Lo pone `npx eas-cli init` en app.json; sin él no hay token de Expo Push */
const projectId: string | undefined =
  Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;

/**
 * Pide permiso y registra este celular para los avisos del empleado.
 * Nunca lanza: sin permiso, sin projectId o en Expo Go (Android) solo no hay avisos.
 */
export async function registrarPush(token: string) {
  try {
    if (!projectId) {
      console.warn('Push desactivado: falta extra.eas.projectId (ejecuta `npx eas-cli init`)');
      return;
    }
    // En Android 13+ el canal debe existir antes de pedir el permiso
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Avisos',
        importance: AndroidImportance.HIGH,
      });
    }
    let { granted } = await Notifications.getPermissionsAsync();
    if (!granted) ({ granted } = await Notifications.requestPermissionsAsync());
    if (!granted) return;

    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    await api('/checador/push/expo', { token, body: { token: data } });
  } catch (e) {
    console.warn('No se pudo registrar el push', e);
  }
}

/** Al cerrar sesión: el celular deja de recibir los avisos de este empleado */
export async function quitarPush(token: string) {
  await api('/checador/push/expo', { token, method: 'DELETE' }).catch(() => undefined);
}

/** Pestaña que abre un aviso tocado (la manda el servidor en data.seccion) */
export function rutaDeAviso(response: Notifications.NotificationResponse | null | undefined) {
  const seccion = response?.notification.request.content.data?.seccion;
  return seccion === 'vacaciones' ? '/vacaciones' : seccion === 'tiempo-extra' ? '/tiempo-extra' : null;
}
