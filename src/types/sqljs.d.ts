declare module 'sql.js' {
  export interface SqlJsStatement {
    bind(values?: Array<string | number | null>): boolean;
    step(): boolean;
    getAsObject(): Record<string, string | number | null>;
    free(): boolean;
  }

  export interface Database {
    run(sql: string, params?: Array<string | number | null>): Database;
    prepare(sql: string): SqlJsStatement;
    export(): Uint8Array;
    close(): void;
  }

  export interface SqlJsStatic {
    Database: new (data?: ArrayLike<number> | null) => Database;
  }

  export default function initSqlJs(config?: {
    locateFile?: (file: string) => string;
  }): Promise<SqlJsStatic>;
}
