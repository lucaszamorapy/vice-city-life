import { describe, expect, it, vi } from 'vitest';
import {
  NativeCapacitorSqliteAdapter,
  type NativeSqliteConnectionLike,
  type SqlValue,
} from '../core/db/sqlite-adapter';
import { runMigrations, seedInitialData } from '../core/db/database';

/**
 * Simula fielmente o comportamento de transação do `Database.java`
 * em `@capacitor-community/sqlite@7.0.3` no Android:
 * - execute(sql, true) e run(sql, params, true) abrem/fecham transação automática
 * - beginTransaction() lança "Already in transaction" se já houver transação ativa
 * - commitTransaction() lança "No transaction active" se não houver transação ativa
 * - rollbackTransaction() encerra se ativa
 */
function createAndroidLikeMockConnection() {
  let inTransaction = false;
  let open = true;
  const calls: Array<{ method: string; sql?: string; transaction?: boolean }> = [];
  const appliedMigrations = new Set<number>();

  const beginTx = async () => {
    if (!open) throw new Error('Database not opened');
    if (inTransaction) throw new Error('Already in transaction');
    inTransaction = true;
    calls.push({ method: 'beginTransaction' });
    return { changes: { changes: 0 } };
  };

  const commitTx = async () => {
    if (!open) throw new Error('Database not opened');
    if (!inTransaction) throw new Error('No transaction active');
    inTransaction = false;
    calls.push({ method: 'commitTransaction' });
    return { changes: { changes: 0 } };
  };

  const rollbackTx = async () => {
    if (!open) throw new Error('Database not opened');
    if (inTransaction) {
      inTransaction = false;
    }
    calls.push({ method: 'rollbackTransaction' });
    return { changes: { changes: 0 } };
  };

  const conn: NativeSqliteConnectionLike = {
    open: vi.fn(async () => {
      open = true;
    }),
    close: vi.fn(async () => {
      open = false;
    }),
    isTransactionActive: vi.fn(async () => ({ result: inTransaction })),
    beginTransaction: vi.fn(beginTx),
    commitTransaction: vi.fn(commitTx),
    rollbackTransaction: vi.fn(rollbackTx),
    execute: vi.fn(async (sql: string, transaction = true) => {
      if (!open) throw new Error('Database not opened');
      calls.push({ method: 'execute', sql, transaction });
      if (transaction) {
        await beginTx();
        try {
          if (/^\s*BEGIN\b|^\s*COMMIT\b|^\s*ROLLBACK\b/i.test(sql)) {
            throw new Error('Execute: Cannot perform this operation because there is no current transaction.');
          }
          await commitTx();
        } catch (err) {
          if (inTransaction) await rollbackTx();
          throw err;
        }
      }
      return { changes: { changes: 1 } };
    }),
    run: vi.fn(async (sql: string, params: SqlValue[] = [], transaction = true) => {
      if (!open) throw new Error('Database not opened');
      calls.push({ method: 'run', sql, transaction });
      if (transaction) {
        await beginTx();
        try {
          if (sql.includes('INSERT INTO schema_migrations') && typeof params[0] === 'number') {
            appliedMigrations.add(params[0]);
          }
          await commitTx();
        } catch (err) {
          if (inTransaction) await rollbackTx();
          throw err;
        }
      } else {
        if (sql.includes('INSERT INTO schema_migrations') && typeof params[0] === 'number') {
          appliedMigrations.add(params[0]);
        }
      }
      return { changes: { changes: 1 } };
    }),
    query: vi.fn(async (sql: string) => {
      if (!open) throw new Error('Database not opened');
      calls.push({ method: 'query', sql });
      if (sql.includes('FROM schema_migrations')) {
        return { values: Array.from(appliedMigrations).map((version) => ({ version })) };
      }
      return { values: [] };
    }),
  };

  return {
    conn,
    calls,
    isInTransaction: () => inTransaction,
  };
}

describe('NativeCapacitorSqliteAdapter (compatibilidade Android v7.0.3)', () => {
  it('executa migrations em instalação limpa e em reabertura sem conflitos de transação', async () => {
    const mock = createAndroidLikeMockConnection();
    const adapter = new NativeCapacitorSqliteAdapter(mock.conn);

    // 1. Instalação limpa
    await runMigrations(adapter, 1_700_000_000_000);
    await seedInitialData(adapter, 1_700_000_000_000);
    expect(mock.isInTransaction()).toBe(false);

    // Garante que dentro de transação manual nenhum execute/run usou transaction=true
    const executePragmaCalls = mock.calls.filter(
      (c) => c.method === 'execute' && c.sql && /^\s*PRAGMA\b/i.test(c.sql)
    );
    expect(executePragmaCalls.every((c) => c.transaction === false)).toBe(true);

    // 2. Reabertura com banco já existente (não reaplica migrations)
    const txCountBefore = mock.calls.filter((c) => c.method === 'beginTransaction').length;
    await runMigrations(adapter, 1_700_000_100_000);
    expect(mock.isInTransaction()).toBe(false);
    // Apenas PRAGMA + CREATE TABLE IF NOT EXISTS (auto-tx = 1) e zero novas migrations manuais
    const txCountAfter = mock.calls.filter((c) => c.method === 'beginTransaction').length;
    expect(txCountAfter - txCountBefore).toBe(1);
  });

  it('usa beginTransaction/commitTransaction e passa transaction=false em chamadas aninhadas', async () => {
    const mock = createAndroidLikeMockConnection();
    const adapter = new NativeCapacitorSqliteAdapter(mock.conn);

    await adapter.transaction(async () => {
      await adapter.execute('CREATE TABLE IF NOT EXISTS t (id TEXT PRIMARY KEY);');
      await adapter.transaction(async () => {
        await adapter.run('INSERT INTO t (id) VALUES (?)', ['1']);
      });
    });

    expect(mock.isInTransaction()).toBe(false);
    expect(mock.conn.beginTransaction).toHaveBeenCalledTimes(1);
    expect(mock.conn.commitTransaction).toHaveBeenCalledTimes(1);
    expect(mock.conn.rollbackTransaction).not.toHaveBeenCalled();

    const execCall = mock.calls.find((c) => c.method === 'execute');
    const runCall = mock.calls.find((c) => c.method === 'run');
    expect(execCall?.transaction).toBe(false);
    expect(runCall?.transaction).toBe(false);
  });

  it('faz rollback automático quando ocorre falha e não deixa transação pendente', async () => {
    const mock = createAndroidLikeMockConnection();
    const adapter = new NativeCapacitorSqliteAdapter(mock.conn);

    await expect(
      adapter.transaction(async () => {
        await adapter.run('INSERT INTO workouts (id) VALUES (?)', ['w1']);
        throw new Error('Falha simulada');
      })
    ).rejects.toThrow('Falha simulada');

    expect(mock.isInTransaction()).toBe(false);
    expect(mock.conn.rollbackTransaction).toHaveBeenCalledTimes(1);
    expect(mock.conn.commitTransaction).not.toHaveBeenCalled();
  });

  it('bloqueia BEGIN/COMMIT/ROLLBACK diretos em execute()', async () => {
    const mock = createAndroidLikeMockConnection();
    const adapter = new NativeCapacitorSqliteAdapter(mock.conn);

    await expect(adapter.execute('BEGIN TRANSACTION;')).rejects.toThrow(
      'Use db.transaction(...)'
    );
    await expect(adapter.execute('COMMIT;')).rejects.toThrow('Use db.transaction(...)');
    await expect(adapter.execute('ROLLBACK;')).rejects.toThrow('Use db.transaction(...)');
  });

  it('executa rollback seguro ao fechar conexão com transação pendente', async () => {
    const mock = createAndroidLikeMockConnection();
    const adapter = new NativeCapacitorSqliteAdapter(mock.conn);

    await mock.conn.beginTransaction();
    expect(mock.isInTransaction()).toBe(true);

    await adapter.close();
    expect(mock.isInTransaction()).toBe(false);
    expect(mock.conn.rollbackTransaction).toHaveBeenCalledTimes(1);
    expect(mock.conn.close).toHaveBeenCalledTimes(1);
  });
});
