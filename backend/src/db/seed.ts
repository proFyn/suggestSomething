import { db, pool } from './connection.js';
import { categories, type NewCategory } from './schema.js';

const INITIAL_CATEGORIES: NewCategory[] = [
  {
    slug: 'books',
    name: 'Books',
    description: 'Fiction, non-fiction, essays, and must-reads.',
    sortOrder: 1,
  },
  {
    slug: 'movies',
    name: 'Movies & TV',
    description: 'Films, documentaries, and series worth watching.',
    sortOrder: 2,
  },
  {
    slug: 'music',
    name: 'Music',
    description: 'Albums, artists, tracks, and playlists.',
    sortOrder: 3,
  },
  {
    slug: 'podcasts',
    name: 'Podcasts',
    description: 'Shows and standout episodes.',
    sortOrder: 4,
  },
  {
    slug: 'tools',
    name: 'Tools & Apps',
    description: 'Software, websites, and productivity picks.',
    sortOrder: 5,
  },
  {
    slug: 'games',
    name: 'Games',
    description: 'Video games, indie gems, and board games.',
    sortOrder: 6,
  },
  {
    slug: 'articles',
    name: 'Articles',
    description: 'Long-reads, blog posts, and deep dives.',
    sortOrder: 7,
  },
  {
    slug: 'places',
    name: 'Places',
    description: 'Cafes, cities, spots, and hidden gems.',
    sortOrder: 8,
  },
];

async function seed() {
  console.log('Seeding categories...');
  await db
    .insert(categories)
    .values(INITIAL_CATEGORIES)
    .onConflictDoNothing({ target: categories.slug });

  const all = await db.select().from(categories);
  console.log(`Seed complete — ${all.length} categories in database.`);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
