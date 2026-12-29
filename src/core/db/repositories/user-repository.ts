import type { UserProfile, UserSettings } from '../../../shared/types/domain';
import type { SqlAdapter } from '../sqlite-adapter';
import { DEFAULT_USER_SETTINGS } from '../database';

interface UserRow {
  id: string;
  name: string;
  avatar_color: string;
  avatar_image: string | null;
  created_at: number;
  updated_at: number;
}

export class UserRepository {
  private db: SqlAdapter;

  constructor(db: SqlAdapter) {
    this.db = db;
  }

  async getProfile(): Promise<UserProfile> {
    const rows = await this.db.query<UserRow>(`SELECT * FROM users LIMIT 1`);
    const row = rows[0];
    if (!row) {
      const now = Date.now();
      return {
        id: 'local_user',
        name: 'Jason',
        avatarColor: '#A78BFA',
        avatarImage: null,
        createdAt: now,
        updatedAt: now,
      };
    }
    return {
      id: row.id,
      name: row.name,
      avatarColor: row.avatar_color,
      avatarImage: row.avatar_image,
      createdAt: Number(row.created_at),
      updatedAt: Number(row.updated_at),
    };
  }

  async updateProfile(data: {
    name: string;
    avatarColor: string;
    avatarImage?: string | null;
    now?: number;
  }): Promise<UserProfile> {
    const now = data.now ?? Date.now();
    const current = await this.getProfile();
    await this.db.run(
      `UPDATE users SET name = ?, avatar_color = ?, avatar_image = ?, updated_at = ? WHERE id = ?`,
      [data.name.trim(), data.avatarColor, data.avatarImage ?? null, now, current.id]
    );
    return {
      ...current,
      name: data.name.trim(),
      avatarColor: data.avatarColor,
      avatarImage: data.avatarImage ?? null,
      updatedAt: now,
    };
  }

  async getSettings(): Promise<UserSettings> {
    const rows = await this.db.query<{ value_json: string }>(
      `SELECT value_json FROM user_settings WHERE key = ?`,
      ['app_settings']
    );
    if (!rows[0]) return { ...DEFAULT_USER_SETTINGS };
    try {
      const parsed = JSON.parse(rows[0].value_json) as Partial<UserSettings>;
      return {
        ...DEFAULT_USER_SETTINGS,
        ...parsed,
        notifications: {
          ...DEFAULT_USER_SETTINGS.notifications,
          ...(parsed.notifications ?? {}),
          categories: {
            ...DEFAULT_USER_SETTINGS.notifications.categories,
            ...(parsed.notifications?.categories ?? {}),
          },
        },
      };
    } catch {
      return { ...DEFAULT_USER_SETTINGS };
    }
  }

  async saveSettings(settings: UserSettings, now = Date.now()): Promise<void> {
    await this.db.run(
      `INSERT INTO user_settings (key, value_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`,
      ['app_settings', JSON.stringify(settings), now]
    );
  }
}
