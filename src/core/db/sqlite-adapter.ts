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

const DB_NAME = 'vice_city_life_db';
const IDB_NAME = 'vice_city_life_idb';
const IDB_STORE = 'sqlite_store';
const IDB_KEY = 'db_binary';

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

class WebSqlJsAdapter implements SqlAdapter {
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
    this.db.run(sql);
    await this.persistIfNeeded();
  }

  async run(sql: string, params: SqlValue[] = []): Promise<void> {
    const stmt = this.db.prepare(sql);
    try {
      stmt.bind(params);
      stmt.step();
    } finally {
      stmt.free();
    }
    await this.persistIfNeeded();
  }

  async query<T = SqlRow>(sql: string, params: SqlValue[] = []): Promise<T[]> {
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
  }

  async transaction(fn: () => Promise<void>): Promise<void> {
    const isOuter = this.transactionDepth === 0;
    this.transactionDepth += 1;
    if (isOuter) {
      this.db.run('BEGIN TRANSACTION;');
    }
    try {
      await fn();
      if (isOuter) {
        this.db.run('COMMIT;');
      }
    } catch (err) {
      if (isOuter) {
        this.db.run('ROLLBACK;');
      }
      throw err;
    } finally {
      this.transactionDepth -= 1;
      await this.persistIfNeeded();
    }
  }

  async close(): Promise<void> {
    await this.persistIfNeeded();
    this.db.close();
  }
}

class NativeCapacitorSqliteAdapter implements SqlAdapter {
  private conn: SQLiteDBConnection;
  private transactionDepth = 0;

  constructor(conn: SQLiteDBConnection) {
    this.conn = conn;
  }

  async execute(sql: string): Promise<void> {
    await this.conn.execute(sql);
  }

  async run(sql: string, params: SqlValue[] = []): Promise<void> {
    await this.conn.run(sql, params);
  }

  async query<T = SqlRow>(sql: string, params: SqlValue[] = []): Promise<T[]> {
    const res = await this.conn.query(sql, params);
    return (res.values ?? []) as T[];
  }

  async transaction(fn: () => Promise<void>): Promise<void> {
    const isOuter = this.transactionDepth === 0;
    this.transactionDepth += 1;
    if (isOuter) {
      await this.conn.execute('BEGIN TRANSACTION;');
    }
    try {
      await fn();
      if (isOuter) {
        await this.conn.execute('COMMIT;');
      }
    } catch (err) {
      if (isOuter) {
        await this.conn.execute('ROLLBACK;');
      }
      throw err;
    } finally {
      this.transactionDepth -= 1;
    }
  }

  async close(): Promise<void> {
    await this.conn.close();
  }
}

export async function createSqliteAdapter(options?: {
  inMemory?: boolean;
}): Promise<SqlAdapter> {
  if (!options?.inMemory && Capacitor.isNativePlatform()) {
    const sqlite = new SQLiteConnection(CapacitorSQLite);
    const ret = await sqlite.checkConnectionsConsistency();
    const isConn = (await sqlite.isConnection(DB_NAME, false)).result;
    const conn =
      ret.result && isConn
        ? await sqlite.retrieveConnection(DB_NAME, false)
        : await sqlite.createConnection(DB_NAME, false, 'no-encryption', 1, false);
    await conn.open();
    return new NativeCapacitorSqliteAdapter(conn);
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
    return new WebSqlJsAdapter(new SQL.Database());
  }

  const savedBytes = await loadFromIndexedDB();
  const db = savedBytes ? new SQL.Database(savedBytes) : new SQL.Database();
  return new WebSqlJsAdapter(db);
}
