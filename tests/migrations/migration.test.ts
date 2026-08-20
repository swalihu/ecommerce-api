import { readFileSync } from 'fs';
import { readdirSync } from 'fs';
import { join } from 'path';

const MIGRATIONS_DIR = join(__dirname, '../../prisma/migrations');
const DOCS_FILE = join(__dirname, '../../docs/migrations.md');

function migrationDirs(): string[] {
  return readdirSync(MIGRATIONS_DIR)
    .filter(
      (name) =>
        join(MIGRATIONS_DIR, name) &&
        readdirSync(join(MIGRATIONS_DIR, name)).some((f) => f === 'migration.sql')
    )
    .sort();
}

function migrationSql(dir: string): string {
  return readFileSync(join(MIGRATIONS_DIR, dir, 'migration.sql'), 'utf8');
}

describe('database migrations (structural)', () => {
  it('has migration directories in numeric order', () => {
    const dirs = migrationDirs();
    expect(dirs).toEqual(['0001_init', '0002_add_indexes_and_constraints']);
  });

  it('0001 creates all approved tables with keys and foreign keys', () => {
    const sql = migrationSql('0001_init');
    for (const table of [
      'users',
      'categories',
      'products',
      'cart_items',
      'orders',
      'order_items',
    ]) {
      expect(sql).toContain(`CREATE TABLE "${table}"`);
      expect(sql).toContain(`CONSTRAINT "${table}_pkey" PRIMARY KEY ("id")`);
    }
    expect(sql).toContain(`CREATE UNIQUE INDEX "users_email_key"`);
    expect(sql).toContain(`CREATE UNIQUE INDEX "categories_name_key"`);
    expect(sql).toContain(`CREATE UNIQUE INDEX "products_sku_key"`);
    expect(sql).toContain(`CREATE UNIQUE INDEX "cart_items_user_id_product_id_key"`);
    expect(sql).toContain('REFERENCES');
  });

  it('0002 adds indexes and check constraints with documented reverse operations', () => {
    const sql = migrationSql('0002_add_indexes_and_constraints');
    for (const index of [
      'IX_products_category_id',
      'IX_orders_user_id',
      'IX_orders_status',
      'IX_order_items_order_id',
      'IX_order_items_product_id',
    ]) {
      expect(sql).toContain(`CREATE INDEX IF NOT EXISTS "${index}"`);
    }
    for (const constraint of [
      'products_price_nonnegative',
      'products_stock_quantity_nonnegative',
      'cart_items_quantity_positive',
      'order_items_quantity_positive',
      'order_items_unit_price_nonnegative',
      'order_items_line_total_nonnegative',
      'orders_total_nonnegative',
    ]) {
      expect(sql).toContain(`ADD CONSTRAINT "${constraint}" CHECK`);
      expect(sql).toContain(`DROP CONSTRAINT "${constraint}"`);
    }
    for (const index of [
      'IX_products_category_id',
      'IX_orders_user_id',
      'IX_orders_status',
      'IX_order_items_order_id',
      'IX_order_items_product_id',
    ]) {
      expect(sql).toContain(`DROP INDEX IF EXISTS "${index}"`);
    }
  });

  it('migrations do not target production data or contain secrets', () => {
    for (const dir of migrationDirs()) {
      const sql = migrationSql(dir);
      // No seeded/literal data and no assigned secrets.
      expect(sql).not.toMatch(/INSERT INTO/i);
      expect(sql).not.toMatch(/\bVALUES\s*\(/i);
      expect(sql).not.toMatch(/['"]sk_[^'"]*['"]/i);
      // No destructive operations.
      expect(sql).not.toMatch(/DROP TABLE/);
      expect(sql).not.toMatch(/TRUNCATE/);
    }
  });

  it('migration test instructions are documented', () => {
    const docs = readFileSync(DOCS_FILE, 'utf8');
    for (const keyword of [
      'DATABASE_URL',
      'prisma:migrate:dev',
      'npm test',
      'production data',
      'isolated',
    ]) {
      expect(docs).toContain(keyword);
    }
  });
});
