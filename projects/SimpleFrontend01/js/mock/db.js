// SPDX-License-Identifier: Apache-2.0
//
// The mock database: SQLite compiled to WebAssembly (sql.js, loaded by a <script> in index.html with
// its version and SRI). It lives in the page: every load starts from the schema and the seed, and
// nothing is kept (a real server keeps its data; this one only has to look like one).
// Statements are prepared and bound, so a value never becomes part of the SQL text.

import { config } from '../config.js';
import { schema } from './schema.js';
import { seed } from './seed.js';

let opening = null;

async function create() {
  if (typeof window.initSqlJs !== 'function') {
    throw new Error('sql.js is not loaded: check the <script> of sql-wasm.js in index.html.');
  }
  const SQL = await window.initSqlJs({ locateFile: (file) => config.sqlJsBase + file });
  const db = new SQL.Database();
  db.run('PRAGMA foreign_keys = ON;');
  db.exec(schema);
  await seed(db);

  return {
    /** The rows of a SELECT as objects. */
    query(sql, params) {
      const stmt = db.prepare(sql);
      try {
        stmt.bind(params || []);
        const rows = [];
        while (stmt.step()) rows.push(stmt.getAsObject());
        return rows;
      } finally {
        stmt.free();
      }
    },
    /** The first row of a SELECT, or null. */
    one(sql, params) {
      const rows = this.query(sql, params);
      return rows.length ? rows[0] : null;
    },
    /** An INSERT, UPDATE or DELETE: how many rows it changed. */
    run(sql, params) {
      db.run(sql, params || []);
      return db.getRowsModified();
    },
    /** The id the last INSERT made. */
    lastId() {
      return this.one('SELECT last_insert_rowid() AS id').id;
    },
    /** Runs `work` in a transaction: all of it or none of it. */
    transaction(work) {
      db.run('BEGIN');
      try {
        const result = work(this);
        db.run('COMMIT');
        return result;
      } catch (error) {
        db.run('ROLLBACK');
        throw error;
      }
    }
  };
}

/** The database, made on the first call and shared after that. */
export function openDb() {
  if (!opening) opening = create();
  return opening;
}
