import { NativeTabs } from 'expo-router/native-tabs';

import { Colors } from '@/constants/theme';
import { useSession } from '@/lib/session';

export default function AppTabs() {
  // Permisos y vacaciones solo si la empresa los activó
  const opciones = useSession().me?.opciones;

  return (
    <NativeTabs
      backgroundColor={Colors.backgroundElement}
      indicatorColor={Colors.accentWash}
      tintColor={Colors.accent}
      iconColor={{ default: Colors.textSecondary, selected: Colors.accent }}
      labelStyle={{ default: { color: Colors.textSecondary }, selected: { color: Colors.accent } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Checador</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="clock" md="schedule" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="permisos" hidden={!opciones?.permisos}>
        <NativeTabs.Trigger.Label>Permisos</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="doc.text" md="description" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="tiempo-extra">
        <NativeTabs.Trigger.Label>Tiempo extra</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="timer" md="more_time" />
      </NativeTabs.Trigger>

      <NativeTabs.Trigger name="vacaciones" hidden={!opciones?.vacaciones}>
        <NativeTabs.Trigger.Label>Vacaciones</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="calendar" md="event" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
