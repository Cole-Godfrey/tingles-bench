import { Router, Request, Response } from 'express';
import { nanoid } from 'nanoid';
import UAParser from 'ua-parser-js';
import db from '../db';

const router = Router();

router.get('/:code', (req: Request, res: Response) => {
  const code = req.params.code as string;

  if (code.startsWith('api/')) {
    return;
  }

  const link = db.prepare('SELECT * FROM links WHERE short_code = ?').get(code) as any;

  if (!link) {
    res.status(404).send('Link not found');
    return;
  }

  const ua = new UAParser(req.headers['user-agent'] || '');
  const id = nanoid(12);
  const now = new Date().toISOString();

  const clickData = {
    id,
    link_id: link.id,
    clicked_at: now,
    referrer: req.get('Referrer') || '',
    user_agent: req.headers['user-agent'] || '',
    ip_address: req.ip || req.socket.remoteAddress || '',
    browser: ua.getBrowser().name || '',
    os: ua.getOS().name || '',
    country: '',
  };

  db.prepare(
    `INSERT INTO clicks (id, link_id, clicked_at, referrer, user_agent, ip_address, browser, os, country) VALUES (@id, @link_id, @clicked_at, @referrer, @user_agent, @ip_address, @browser, @os, @country)`
  ).run(clickData);

  res.redirect(301, link.target_url);
});

export default router;
