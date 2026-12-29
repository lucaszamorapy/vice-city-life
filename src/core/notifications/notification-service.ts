import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { ATTRIBUTE_META } from '../../shared/constants/attributes';
import type { ActivityWindow, AttributeKey, NotificationSettings } from '../../shared/types/domain';
import { HOUR_MS } from '../engines/clock';

const NOTIFICATION_ID_BASE: Record<AttributeKey, number> = {
  strength: 1000,
  cardio: 2000,
  focus: 3000,
  nutrition: 4000,
  sleep: 5000,
  leisure: 6000,
};

export async function requestNotificationPermission(): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) {
    return false;
  }
  try {
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display === 'granted') return true;
    const req = await LocalNotifications.requestPermissions();
    return req.display === 'granted';
  } catch {
    return false;
  }
}

export async function rescheduleWindowNotifications(
  windows: Record<AttributeKey, ActivityWindow>,
  settings: NotificationSettings,
  now = Date.now()
): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;

  try {
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') return;

    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({ notifications: pending.notifications });
    }

    if (!settings.enabled) return;

    const notifications: Array<{
      id: number;
      title: string;
      body: string;
      schedule: { at: Date };
    }> = [];

    for (const key of Object.keys(windows) as AttributeKey[]) {
      if (!settings.categories[key]) continue;
      const win = windows[key];
      if (!win || win.state === 'PAUSED') continue;

      const label = ATTRIBUTE_META[key].label;
      const baseId = NOTIFICATION_ID_BASE[key];

      if (win.state === 'ACTIVE') {
        // Aviso 3 horas antes de encerrar a janela
        const warningAt = win.expiresAt - 3 * HOUR_MS;
        if (warningAt > now + 60_000) {
          notifications.push({
            id: baseId + 1,
            title: `${label} — Janela expirando`,
            body: `Sua janela de ${label} está prestes a encerrar. Registre uma atividade para manter seu progresso.`,
            schedule: { at: new Date(warningAt) },
          });
        }

        // Aviso quando a janela encerrar
        if (win.expiresAt > now + 60_000) {
          notifications.push({
            id: baseId + 2,
            title: `${label} — Janela encerrada`,
            body: `Sua janela de ${label} foi encerrada. Você tem 12 horas de tolerância antes da perda de pontos.`,
            schedule: { at: new Date(win.expiresAt) },
          });
        }
      }

      if (win.state === 'RECOVERY' && win.recoveryEndsAt && win.recoveryEndsAt > now + 60_000) {
        notifications.push({
          id: baseId + 3,
          title: `${label} — Recuperação concluída`,
          body: `Sua recuperação em ${label} terminou e uma nova janela está aberta.`,
          schedule: { at: new Date(win.recoveryEndsAt) },
        });
      }
    }

    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }
  } catch {
    // Falha de permissão/notificação não deve bloquear o uso do aplicativo
  }
}
