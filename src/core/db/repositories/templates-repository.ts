import type { ActivityTemplate, AttributeKey } from '../../../shared/types/domain';
import type { SqlAdapter } from '../sqlite-adapter';

interface TemplateRow {
  id: string;
  attribute_key: string;
  title: string;
  subtitle: string;
  payload_json: string;
  usage_count: number;
  last_completed_at: number | null;
  created_at: number;
}

export class TemplatesRepository {
  private db: SqlAdapter;

  constructor(db: SqlAdapter) {
    this.db = db;
  }

  async listAll(): Promise<ActivityTemplate[]> {
    const rows = await this.db.query<TemplateRow>(
      `SELECT * FROM activity_templates ORDER BY usage_count DESC, created_at DESC`
    );
    return rows.map((r) => ({
      id: r.id,
      attributeKey: r.attribute_key as AttributeKey,
      title: r.title,
      subtitle: r.subtitle,
      payload: JSON.parse(r.payload_json) as Record<string, unknown>,
      usageCount: Number(r.usage_count),
      lastCompletedAt: r.last_completed_at !== null ? Number(r.last_completed_at) : null,
      createdAt: Number(r.created_at),
    }));
  }

  async save(template: ActivityTemplate): Promise<void> {
    await this.db.run(
      `INSERT INTO activity_templates (
        id, attribute_key, title, subtitle, payload_json, usage_count, last_completed_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        subtitle = excluded.subtitle,
        payload_json = excluded.payload_json,
        usage_count = excluded.usage_count,
        last_completed_at = excluded.last_completed_at`,
      [
        template.id,
        template.attributeKey,
        template.title,
        template.subtitle,
        JSON.stringify(template.payload),
        template.usageCount,
        template.lastCompletedAt,
        template.createdAt,
      ]
    );
  }

  async markCompleted(id: string, now: number): Promise<void> {
    await this.db.run(
      `UPDATE activity_templates SET usage_count = usage_count + 1, last_completed_at = ? WHERE id = ?`,
      [now, id]
    );
  }

  async delete(id: string): Promise<void> {
    await this.db.run(`DELETE FROM activity_templates WHERE id = ?`, [id]);
  }
}
