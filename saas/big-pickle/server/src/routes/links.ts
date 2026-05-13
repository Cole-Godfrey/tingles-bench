import { Router, Response } from 'express';
import { nanoid } from 'nanoid';
import db from '../db';
import { authenticateToken, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/', authenticateToken, (req: AuthRequest, res: Response) => {
  const links = db.prepare(
    'SELECT l.*, (SELECT COUNT(*) FROM clicks c WHERE c.link_id = l.id) as click_count FROM links l WHERE l.user_id = ? ORDER BY l.created_at DESC'
  ).all(req.userId);
  res.json({ links });
});

router.post('/', authenticateToken, (req: AuthRequest, res: Response) => {
  const { target_url, title } = req.body;

  if (!target_url) {
    res.status(400).json({ error: 'Target URL is required' });
    return;
  }

  let url = target_url;
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = 'https://' + url;
  }

  try {
    new URL(url);
  } catch {
    res.status(400).json({ error: 'Invalid URL format' });
    return;
  }

  const id = nanoid(12);
  const short_code = nanoid(6);
  const now = new Date().toISOString();

  db.prepare(
    'INSERT INTO links (id, user_id, short_code, target_url, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(id, req.userId, short_code, url, title || '', now, now);

  const link = db.prepare('SELECT * FROM links WHERE id = ?').get(id);
  res.status(201).json({ link });
});

router.get('/:id', authenticateToken, (req: AuthRequest, res: Response) => {
  const link = db.prepare('SELECT * FROM links WHERE id = ? AND user_id = ?').get(req.params.id, req.userId) as any;

  if (!link) {
    res.status(404).json({ error: 'Link not found' });
    return;
  }

  const clicks = db.prepare(
    'SELECT * FROM clicks WHERE link_id = ? ORDER BY clicked_at DESC LIMIT 100'
  ).all(link.id);

  const clickCount = db.prepare('SELECT COUNT(*) as count FROM clicks WHERE link_id = ?').get(link.id) as any;

  const clicksByDate = db.prepare(
    `SELECT date(clicked_at) as date, COUNT(*) as count FROM clicks WHERE link_id = ? GROUP BY date(clicked_at) ORDER BY date DESC`
  ).all(link.id);

  const clicksByBrowser = db.prepare(
    `SELECT browser, COUNT(*) as count FROM clicks WHERE link_id = ? AND browser != '' GROUP BY browser ORDER BY count DESC`
  ).all(link.id);

  const clicksByOS = db.prepare(
    `SELECT os, COUNT(*) as count FROM clicks WHERE link_id = ? AND os != '' GROUP BY os ORDER BY count DESC`
  ).all(link.id);

  const clicksByReferrer = db.prepare(
    `SELECT referrer, COUNT(*) as count FROM clicks WHERE link_id = ? AND referrer != '' GROUP BY referrer ORDER BY count DESC LIMIT 10`
  ).all(link.id);

  res.json({
    link,
    analytics: {
      totalClicks: clickCount.count,
      clicksByDate,
      clicksByBrowser,
      clicksByOS,
      clicksByReferrer,
      recentClicks: clicks.slice(0, 20),
    },
  });
});

router.put('/:id', authenticateToken, (req: AuthRequest, res: Response) => {
  const { target_url, title } = req.body;
  const link = db.prepare('SELECT * FROM links WHERE id = ? AND user_id = ?').get(req.params.id, req.userId) as any;

  if (!link) {
    res.status(404).json({ error: 'Link not found' });
    return;
  }

  let url = target_url || link.target_url;
  if (!url.startsWith('http://') && !url.startsWith('https://')) {
    url = 'https://' + url;
  }

  const now = new Date().toISOString();
  db.prepare(
    'UPDATE links SET target_url = ?, title = ?, updated_at = ? WHERE id = ?'
  ).run(url, title ?? link.title, now, req.params.id);

  const updated = db.prepare('SELECT * FROM links WHERE id = ?').get(req.params.id);
  res.json({ link: updated });
});

router.delete('/:id', authenticateToken, (req: AuthRequest, res: Response) => {
  const link = db.prepare('SELECT * FROM links WHERE id = ? AND user_id = ?').get(req.params.id, req.userId) as any;

  if (!link) {
    res.status(404).json({ error: 'Link not found' });
    return;
  }

  db.prepare('DELETE FROM clicks WHERE link_id = ?').run(link.id);
  db.prepare('DELETE FROM links WHERE id = ?').run(link.id);

  res.json({ message: 'Link deleted' });
});

export default router;
