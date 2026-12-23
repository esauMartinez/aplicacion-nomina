import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';

import AppTabs from '@/components/app-tabs';
import { rutaDeAviso } from '@/lib/push';

export default function AppLayout() {
  // Tocar un aviso (con la app abierta, en segundo plano o cerrada) abre su pestaña
  const respuesta = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const ruta = rutaDeAviso(respuesta);
    if (!ruta) return;
    router.navigate(ruta);
    Notifications.clearLastNotificationResponseAsync();
  }, [respuesta]);

  return <AppTabs />;
}
