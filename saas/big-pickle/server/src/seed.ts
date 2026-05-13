import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { nanoid } from 'nanoid';
import db, { initDB } from './db';

initDB();

const email = 'demo@bigpickle.dev';
const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);

let userId: string;

if (existing) {
  userId = (existing as any).id;
  console.log('Demo user already exists');
} else {
  userId = nanoid(12);
  const hash = bcrypt.hashSync('password123', 10);
  db.prepare('INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)').run(
    userId, email, hash, new Date().toISOString()
  );
  console.log('Created demo user:', email, '/ password123');
}

const existingLinks = db.prepare('SELECT COUNT(*) as count FROM links WHERE user_id = ?').get(userId) as any;

if (existingLinks.count === 0) {
  const links = [
    { url: 'https://github.com', title: 'GitHub' },
    { url: 'https://news.ycombinator.com', title: 'Hacker News' },
    { url: 'https://react.dev', title: 'React Docs' },
    { url: 'https://www.typescriptlang.org', title: 'TypeScript' },
    { url: 'https://tailwindcss.com', title: 'Tailwind CSS' },
  ];

  for (const link of links) {
    const id = nanoid(12);
    const code = nanoid(6);
    const now = new Date().toISOString();
    db.prepare(
      'INSERT INTO links (id, user_id, short_code, target_url, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(id, userId, code, link.url, link.title, now, now);

    for (let i = 0; i < Math.floor(Math.random() * 20) + 5; i++) {
      const browsers = ['Chrome', 'Firefox', 'Safari', 'Edge', 'Chrome', 'Chrome'];
      const os = ['macOS', 'Windows', 'Linux', 'iOS', 'Android', 'macOS'];
      const referrers = ['https://twitter.com', 'https://reddit.com', 'https://google.com', 'https://github.com', ''];
      const daysAgo = Math.floor(Math.random() * 30);

      const clickTime = new Date(Date.now() - daysAgo * 86400000 - Math.floor(Math.random() * 86400000) * 1000).toISOString();
      db.prepare(
        `INSERT INTO clicks (id, link_id, clicked_at, referrer, user_agent, ip_address, browser, os, country) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        nanoid(12), id, clickTime,
        referrers[Math.floor(Math.random() * referrers.length)],
        'Mozilla/5.0 (compatible)',
        '192.168.1.1',
        browsers[Math.floor(Math.random() * browsers.length)],
        os[Math.floor(Math.random() * os.length)],
        'United States'
      );
    }
  }
  console.log('Created sample links with click data');
}

console.log('Seed complete!');
process.exit(0);
