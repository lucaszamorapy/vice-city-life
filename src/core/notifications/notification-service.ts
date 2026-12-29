import { Capacitor } from '@capacitor/core';
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications';
import { ATTRIBUTE_META } from '../../shared/constants/attributes';
import type { ActivityWindow, AttributeKey, NotificationSettings } from '../../shared/types/domain';
import { HOUR_MS } from '../engines/clock';

export const NOTIFICATION_SMALL_ICON = 'ic_stat_vice_city_life';
export const NOTIFICATION_LARGE_ICON = 'ic_notification_large';
export const NOTIFICATION_ICON_COLOR = '#F472B6';

const TEST_NOTIFICATION_ID = 9999;

const NOTIFICATION_ID_BASE: Record<AttributeKey, number> = {
  strength: 1000,
  cardio: 2000,
  focus: 3000,
  nutrition: 4000,
  sleep: 5000,
  leisure: 6000,
};

function buildNotification(params: {
  id: number;
  title: string;
  body: string;
  at: Date;
}): LocalNotificationSchema {
  return {
    id: params.id,
    title: params.title,
    body: params.body,
    smallIcon: NOTIFICATION_SMALL_ICON,
    largeIcon: NOTIFICATION_LARGE_ICON,
    iconColor: NOTIFICATION_ICON_COLOR,
    schedule: { at: params.at },
  };
}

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

export async function sendTestNotification(): Promise<{ ok: boolean; message: string }> {
  if (!Capacitor.isNativePlatform()) {
    return {
      ok: false,
      message: 'Notificações locais nativas estão disponíveis apenas no Android e iOS.',
    };
  }

  try {
    const granted = await requestNotificationPermission();
    if (!granted) {
      return {
        ok: false,
        message: 'Permissão de notificação negada nas configurações do aparelho.',
      };
    }

    await LocalNotifications.schedule({
      notifications: [
        buildNotification({
          id: TEST_NOTIFICATION_ID,
          title: 'Vice City Life — Notificação de teste',
          body: 'Confira o ícone monocromático na barra de status e o ícone colorido no painel.',
          at: new Date(Date.now() + 2000),
        }),
      ],
    });

    return {
      ok: true,
      message: 'Notificação de teste agendada para daqui a 2 segundos.',
    };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error
          ? `Falha ao agendar notificação de teste: ${err.message}`
          : 'Falha ao agendar notificação de teste.',
    };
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
    const toCancel = pending.notifications.filter((n) => n.id !== TEST_NOTIFICATION_ID);
    if (toCancel.length > 0) {
      await LocalNotifications.cancel({ notifications: toCancel });
    }

    if (!settings.enabled) return;

    const notifications: LocalNotificationSchema[] = [];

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
          notifications.push(
            buildNotification({
              id: baseId + 1,
              title: `${label} — Janela expirando`,
              body: `Sua janela de ${label} está prestes a encerrar. Registre uma atividade para manter seu progresso.`,
              at: new Date(warningAt),
            })
          );
        }

        // Aviso quando a janela encerrar
        if (win.expiresAt > now + 60_000) {
          notifications.push(
            buildNotification({
              id: baseId + 2,
              title: `${label} — Janela encerrada`,
              body: `Sua janela de ${label} foi encerrada. Você tem 12 horas de tolerância antes da perda de pontos.`,
              at: new Date(win.expiresAt),
            })
          );
        }
      }

      if (win.state === 'RECOVERY' && win.recoveryEndsAt && win.recoveryEndsAt > now + 60_000) {
        notifications.push(
          buildNotification({
            id: baseId + 3,
            title: `${label} — Recuperação concluída`,
            body: `Sua recuperação em ${label} terminou e uma nova janela está aberta.`,
            at: new Date(win.recoveryEndsAt),
          })
        );
      }
    }

    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }
  } catch {
    // Falha de permissão/notificação não deve bloquear o uso do aplicativo
  }
}
