import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection, type SQLiteDBConnection } from '@capacitor-community/sqlite';
import initSqlJs, { type Database as SqlJsDatabase } from 'sql.js';

export type SqlValue = string | number | null;
export type SqlRow = Record<string, SqlValue>;

export interface SqlAdapter {
  execute(sql: string): Promise<void>;
  run(sql: string, params?: SqlValue[]): Promise<void>;
  query<T = SqlRow>(sql: string, params?: SqlValue[]): Promise<T[]>;
  transaction(fn: () => Promise<void>): Promise<void>;
  close(): Promise<void>;
}

export type NativeSqliteConnectionLike = Pick<
  SQLiteDBConnection,
  | 'open'
  | 'close'
  | 'execute'
  | 'run'
  | 'query'
  | 'beginTransaction'
  | 'commitTransaction'
  | 'rollbackTransaction'
  | 'isTransactionActive'
>;

const DB_NAME = 'vice_city_life_db';
const IDB_NAME = 'vice_city_life_idb';
const IDB_STORE = 'sqlite_store';
const IDB_KEY = 'db_binary';

function summarizeSql(sql: string): string {
  const normalized = sql.replace(/\s+/g, ' ').trim();
  return normalized.length > 140 ? `${normalized.slice(0, 140)}...` : normalized;
}

function isPragmaStatement(sql: string): boolean {
  return /^\s*PRAGMA\b/i.test(sql);
}

function isTransactionControlStatement(sql: string): boolean {
  return /^\s*(BEGIN(\s+TRANSACTION|\s+DEFERRED|\s+IMMEDIATE|\s+EXCLUSIVE)?|COMMIT|END(\s+TRANSACTION)?|ROLLBACK)(\s*;)?\s*$/i.test(
    sql
  );
}

function toDetailedError(operation: string, sql: string | null, err: unknown): Error {
  const baseMessage = err instanceof Error ? err.message : String(err);
  const context = sql ? `${operation} [${summarizeSql(sql)}]` : operation;
  const detailed = new Error(`${context}: ${baseMessage}`);
  if (err instanceof Error && err.stack) {
    detailed.stack = err.stack;
  }
  console.error(`[SQLite] Falha em ${context}:`, err);
  return detailed;
}

function saveToIndexedDB(data: Uint8Array): Promise<void> {
  if (typeof indexedDB === 'undefined') return Promise.resolve();
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(IDB_STORE)) {
          req.result.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(data, IDB_KEY);
        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          resolve();
        };
      };
      req.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function loadFromIndexedDB(): Promise<Uint8Array | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(IDB_STORE)) {
          req.result.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction(IDB_STORE, 'readonly');
        const getReq = tx.objectStore(IDB_STORE).get(IDB_KEY);
        getReq.onsuccess = () => {
          const val = getReq.result;
          db.close();
          resolve(val instanceof Uint8Array ? val : null);
        };
        getReq.onerror = () => {
          db.close();
          resolve(null);
        };
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export class WebSqlJsAdapter implements SqlAdapter {
  private db: SqlJsDatabase;
  private transactionDepth = 0;

  constructor(db: SqlJsDatabase) {
    this.db = db;
  }

  private async persistIfNeeded(): Promise<void> {
    if (this.transactionDepth > 0) return;
    const exported = this.db.export();
    await saveToIndexedDB(exported);
  }

  async execute(sql: string): Promise<void> {
    try {
      this.db.run(sql);
      await this.persistIfNeeded();
    } catch (err) {
      throw toDetailedError('web.execute', sql, err);
    }
  }

  async run(sql: string, params: SqlValue[] = []): Promise<void> {
    try {
      const stmt = this.db.prepare(sql);
      try {
        stmt.bind(params);
        stmt.step();
      } finally {
        stmt.free();
      }
      await this.persistIfNeeded();
    } catch (err) {
      throw toDetailedError('web.run', sql, err);
    }
  }

  async query<T = SqlRow>(sql: string, params: SqlValue[] = []): Promise<T[]> {
    try {
      const stmt = this.db.prepare(sql);
      const rows: T[] = [];
      try {
        stmt.bind(params);
        while (stmt.step()) {
          rows.push(stmt.getAsObject() as T);
        }
      } finally {
        stmt.free();
      }
      return rows;
    } catch (err) {
      throw toDetailedError('web.query', sql, err);
    }
  }

  async transaction(fn: () => Promise<void>): Promise<void> {
    const isOuter = this.transactionDepth === 0;
    this.transactionDepth += 1;
    let begun = false;

    if (isOuter) {
      try {
        this.db.run('BEGIN TRANSACTION;');
        begun = true;
      } catch (err) {
        this.transactionDepth -= 1;
        throw toDetailedError('web.beginTransaction', 'BEGIN TRANSACTION;', err);
      }
    }

    try {
      await fn();
      if (isOuter && begun) {
        this.db.run('COMMIT;');
      }
    } catch (err) {
      if (isOuter && begun) {
        try {
          this.db.run('ROLLBACK;');
        } catch (rollbackErr) {
          console.error('[SQLite] Falha em web.rollbackTransaction:', rollbackErr);
        }
      }
      throw err;
    } finally {
      this.transactionDepth -= 1;
      await this.persistIfNeeded();
    }
  }

  async close(): Promise<void> {
    try {
      await this.persistIfNeeded();
      this.db.close();
    } catch (err) {
      throw toDetailedError('web.close', null, err);
    }
  }
}

/**
 * Adapter nativo para @capacitor-community/sqlite v7.0.3 (Android e iOS).
 *
 * Regras críticas da v7.0.3 no Android (`Database.java`):
 * - `execute(sql, transaction)` e `run(sql, params, transaction)` usam `transaction = true` por padrão.
 * - Chamar `execute('BEGIN TRANSACTION;')` abre uma transação automática e depois executa BEGIN SQL,
 *   causando conflitos e o erro: "Cannot perform this operation because there is no current transaction."
 * - Dentro de uma transação manual aberta com `beginTransaction()`, TODA chamada a `execute` e `run`
 *   deve passar `transaction = false`.
 * - Comandos `PRAGMA` devem ser executados com `transaction = false` (e fora de transações ativas).
 */
export class NativeCapacitorSqliteAdapter implements SqlAdapter {
  private conn: NativeSqliteConnectionLike;
  private transactionDepth = 0;

  constructor(conn: NativeSqliteConnectionLike) {
    this.conn = conn;
  }

  private async hasActiveTransaction(): Promise<boolean> {
    const status = await this.conn.isTransactionActive();
    return Boolean(status?.result);
  }

  async execute(sql: string): Promise<void> {
    if (isTransactionControlStatement(sql)) {
      throw toDetailedError(
        'native.execute',
        sql,
        new Error('Use db.transaction(...) em vez de executar BEGIN/COMMIT/ROLLBACK diretamente.')
      );
    }

    const useAutoTransaction = this.transactionDepth === 0 && !isPragmaStatement(sql);
    try {
      await this.conn.execute(sql, useAutoTransaction);
    } catch (err) {
      throw toDetailedError(
        `native.execute(transaction=${useAutoTransaction})`,
        sql,
        err
      );
    }
  }

  async run(sql: string, params: SqlValue[] = []): Promise<void> {
    const useAutoTransaction = this.transactionDepth === 0;
    try {
      await this.conn.run(sql, params, useAutoTransaction);
    } catch (err) {
      throw toDetailedError(
        `native.run(transaction=${useAutoTransaction})`,
        sql,
        err
      );
    }
  }

  async query<T = SqlRow>(sql: string, params: SqlValue[] = []): Promise<T[]> {
    try {
      const res = await this.conn.query(sql, params);
      return (res.values ?? []) as T[];
    } catch (err) {
      throw toDetailedError('native.query', sql, err);
    }
  }

  async transaction(fn: () => Promise<void>): Promise<void> {
    const isOuter = this.transactionDepth === 0;
    let startedHere = false;

    if (isOuter) {
      const alreadyActive = await this.hasActiveTransaction();
      if (!alreadyActive) {
        try {
          await this.conn.beginTransaction();
          startedHere = true;
        } catch (err) {
          throw toDetailedError('native.beginTransaction', null, err);
        }
      }
    }

    this.transactionDepth += 1;

    try {
      await fn();
      if (isOuter && startedHere) {
        const stillActive = await this.hasActiveTransaction();
        if (stillActive) {
          try {
            await this.conn.commitTransaction();
          } catch (err) {
            throw toDetailedError('native.commitTransaction', null, err);
          }
        }
      }
    } catch (err) {
      if (isOuter && startedHere) {
        try {
          const stillActive = await this.hasActiveTransaction();
          if (stillActive) {
            await this.conn.rollbackTransaction();
          }
        } catch (rollbackErr) {
          console.error('[SQLite] Falha em native.rollbackTransaction:', rollbackErr);
        }
      }
      throw err;
    } finally {
      this.transactionDepth = Math.max(0, this.transactionDepth - 1);
    }
  }

  async close(): Promise<void> {
    try {
      const stillActive = await this.hasActiveTransaction();
      if (stillActive) {
        console.warn('[SQLite] Transação ativa encontrada ao fechar conexão; executando rollback.');
        await this.conn.rollbackTransaction();
      }
      await this.conn.close();
    } catch (err) {
      throw toDetailedError('native.close', null, err);
    }
  }
}

export async function createSqliteAdapter(options?: {
  inMemory?: boolean;
}): Promise<SqlAdapter> {
  if (!options?.inMemory && Capacitor.isNativePlatform()) {
    try {
      const sqlite = new SQLiteConnection(CapacitorSQLite);
      const ret = await sqlite.checkConnectionsConsistency();
      const isConn = (await sqlite.isConnection(DB_NAME, false)).result;
      const conn =
        ret.result && isConn
          ? await sqlite.retrieveConnection(DB_NAME, false)
          : await sqlite.createConnection(DB_NAME, false, 'no-encryption', 1, false);
      await conn.open();

      const adapter = new NativeCapacitorSqliteAdapter(conn);
      await adapter.execute('PRAGMA foreign_keys = ON;');
      console.info(`[SQLite] Conexão nativa aberta com sucesso (${DB_NAME}).`);
      return adapter;
    } catch (err) {
      throw toDetailedError('native.openDatabase', null, err);
    }
  }

  const SQL = await initSqlJs({
    locateFile: () => {
      // Em ambiente Node/Vitest, resolve direto do node_modules
      if (typeof window === 'undefined' || (typeof process !== 'undefined' && process.env?.VITEST)) {
        return 'node_modules/sql.js/dist/sql-wasm.wasm';
      }
      return '/sql-wasm.wasm';
    },
  });

  if (options?.inMemory) {
    const adapter = new WebSqlJsAdapter(new SQL.Database());
    await adapter.execute('PRAGMA foreign_keys = ON;');
    return adapter;
  }

  const savedBytes = await loadFromIndexedDB();
  const db = savedBytes ? new SQL.Database(savedBytes) : new SQL.Database();
  const adapter = new WebSqlJsAdapter(db);
  await adapter.execute('PRAGMA foreign_keys = ON;');
  return adapter;
}
