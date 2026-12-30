import { sql } from 'drizzle-orm';
import { db, pool } from './connection.js';
import {
  bookmarks,
  categories,
  follows,
  likes,
  suggestions,
  users,
} from './schema.js';

async function runDbTest() {
  try {
    console.log('1. Checking connection & seeded categories...');
    const allCategories = await db.select().from(categories);
    if (allCategories.length === 0) {
      throw new Error('No categories found in DB. Run `npm run db:seed` first.');
    }
    console.log(
      `   OK — found ${allCategories.length} categories: ${allCategories.map((c) => c.slug).join(', ')}`
    );

    console.log('2. Checking table row counts...');
    const tables = [
      ['users', users],
      ['categories', categories],
      ['suggestions', suggestions],
      ['likes', likes],
      ['bookmarks', bookmarks],
      ['follows', follows],
    ] as const;

    for (const [name, table] of tables) {
      const [row] = await db.select({ count: sql<number>`count(*)::int` }).from(table);
      console.log(`   - ${name}: ${row?.count ?? 0}`);
    }

    console.log('\nDB check passed!');
  } finally {
    await pool.end();
  }
}

runDbTest().catch((err) => {
  console.error('DB test failed:', err);
  process.exit(1);
});
