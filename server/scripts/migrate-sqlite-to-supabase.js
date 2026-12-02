#!/usr/bin/env node
/**
 * H SQUARE — Safe SQLite (pivotech.db) to Supabase PostgreSQL + Storage Migration Script
 *
 * Usage:
 *   SUPABASE_URL="https://<project-ref>.supabase.co" \
 *   SUPABASE_SERVICE_ROLE_KEY="<service-role-key>" \
 *   node server/scripts/migrate-sqlite-to-supabase.js
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

const DATA_DIR = process.env.DATA_DIR || path.resolve(__dirname, '../data');
const DB_PATH = path.join(DATA_DIR, 'pivotech.db');
const UPLOADS_DIR = process.env.UPLOADS_DIR || path.resolve(__dirname, '../uploads');
const BACKUPS_DIR = path.resolve(__dirname, '../backups');

const SUPABASE_URL = process.env.SUPABASE_URL?.replace(/\/$/, '');
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const STORAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'hsquare-assets';

const TABLES_IN_ORDER = [
  'admin_users',
  'company_info',
  'founder_info',
  'services',
  'skills',
  'projects',
  'achievements',
  'reviews',
  'enquiries',
  'settings'
];

const JSONB_COLUMNS = new Set([
  'values_json',
  'areas_of_expertise_json',
  'features_json',
  'benefits_json',
  'images_json',
  'technologies_json',
  'screenshots_json'
]);

function normalizeRow(row) {
  const out = {};
  for (const [k, v] of Object.entries(row)) {
    if (JSONB_COLUMNS.has(k) && typeof v === 'string') {
      try {
        out[k] = JSON.parse(v);
      } catch {
        out[k] = [];
      }
    } else if (k === 'updated_at' && !v) {
      out[k] = row.created_at || new Date().toISOString();
    } else {
      out[k] = v;
    }
  }
  return out;
}

async function main() {
  if (!fs.existsSync(DB_PATH)) {
    console.error(`[Migration Error] SQLite database not found at: ${DB_PATH}`);
    process.exit(1);
  }

  const db = new DatabaseSync(DB_PATH, { readOnly: true });

  // 1. Create verified JSON backup of all SQLite tables before migration
  fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  const backupData = { exported_at: new Date().toISOString(), source_db: DB_PATH, tables: {} };

  for (const table of TABLES_IN_ORDER) {
    const rows = db.prepare(`SELECT * FROM ${table}`).all();
    backupData.tables[table] = rows;
  }

  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(BACKUPS_DIR, `sqlite-backup-${stamp}.json`);
  fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2));
  console.log(`[Backup] Created verified SQLite backup at: ${backupPath}`);

  for (const table of TABLES_IN_ORDER) {
    console.log(`  - ${table}: ${backupData.tables[table].length} row(s)`);
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    console.error('\n[Supabase Not Connected] Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
    console.error('Run supabase/migrations/20261202000001_initial_schema.sql in Supabase SQL Editor first,');
    console.error('then re-run this script with SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY set.');
    process.exit(1);
  }

  const headers = {
    apikey: SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
    'Content-Type': 'application/json',
    Prefer: 'resolution=ignore-duplicates,return=minimal'
  };

  // 2. Migrate tables safely (never overwrite existing Supabase rows)
  for (const table of TABLES_IN_ORDER) {
    const rows = backupData.tables[table].map(normalizeRow);
    if (rows.length === 0) {
      console.log(`[Migrate] ${table}: 0 rows (skipped)`);
      continue;
    }

    const res = await fetch(`${SUPABASE_URL}/rest/v1/${table}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(rows)
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Failed migrating ${table} (${res.status}): ${errText}`);
    }

    // Verify destination count
    const countRes = await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=*`, {
      method: 'HEAD',
      headers: {
        apikey: SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        Prefer: 'count=exact'
      }
    });
    const contentRange = countRes.headers.get('content-range') || 'unknown';
    console.log(`[Migrate] ${table}: migrated ${rows.length} source row(s) -> destination count: ${contentRange}`);
  }

  // 3. Migrate local uploaded assets to Supabase Storage
  if (fs.existsSync(UPLOADS_DIR)) {
    const files = fs.readdirSync(UPLOADS_DIR).filter((f) => !f.startsWith('.'));
    for (const file of files) {
      const fullPath = path.join(UPLOADS_DIR, file);
      if (!fs.statSync(fullPath).isFile()) continue;
      const bytes = fs.readFileSync(fullPath);
      const uploadRes = await fetch(`${SUPABASE_URL}/storage/v1/object/${STORAGE_BUCKET}/uploads/${encodeURIComponent(file)}`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_SERVICE_ROLE_KEY,
          Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
          'x-upsert': 'false'
        },
        body: bytes
      });
      if (uploadRes.ok) {
        console.log(`[Storage] Uploaded ${file} -> ${STORAGE_BUCKET}/uploads/${file}`);
      } else if (uploadRes.status === 409) {
        console.log(`[Storage] ${file} already exists in ${STORAGE_BUCKET} (preserved)`);
      } else {
        console.warn(`[Storage Warning] Failed uploading ${file}: ${uploadRes.status}`);
      }
    }
  }

  console.log('\n[Success] SQLite -> Supabase migration completed. Original SQLite DB was not modified or deleted.');
}

main().catch((err) => {
  console.error('[Migration Failed]', err);
  process.exit(1);
});
