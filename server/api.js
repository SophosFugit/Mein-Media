const express = require('express');
const path = require('path');
const db = require('./database');
const { crawlDirectory, indexMediaFile } = require('./crawler');
require('dotenv').config();

const router = express.Router();
const MEDIA_PATH = process.env.MEDIA_PATH || '/media';

// Get all media
router.get('/media', async (req, res) => {
  try {
    const { type, search, limit = 50, offset = 0, sort = 'filename' } = req.query;

    let sql = 'SELECT * FROM media';
    const params = [];

    // Filter by type
    if (type && type !== 'all') {
      sql += ' WHERE type = ?';
      params.push(type);
    }

    // Search by filename
    if (search) {
      const where = type && type !== 'all' ? ' AND' : ' WHERE';
      sql += `${where} filename LIKE ?`;
      params.push(`%${search}%`);
    }

    // Sort
    const validSorts = ['filename', 'size', 'created_at', 'duration'];
    const sortField = validSorts.includes(sort) ? sort : 'filename';
    sql += ` ORDER BY ${sortField} ASC`;

    // Pagination
    sql += ' LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const media = await db.all(sql, params);
    
    // Get total count
    let countSql = 'SELECT COUNT(*) as count FROM media';
    let countParams = [];
    if (type && type !== 'all') {
      countSql += ' WHERE type = ?';
      countParams.push(type);
    }
    if (search) {
      const where = type && type !== 'all' ? ' AND' : ' WHERE';
      countSql += `${where} filename LIKE ?`;
      countParams.push(`%${search}%`);
    }
    const { count } = await db.get(countSql, countParams);

    res.json({ media, total: count, limit, offset });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single media
router.get('/media/:id', async (req, res) => {
  try {
    const media = await db.get('SELECT * FROM media WHERE id = ?', [req.params.id]);
    if (!media) return res.status(404).json({ error: 'Not found' });
    res.json(media);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get library statistics
router.get('/stats', async (req, res) => {
  try {
    const stats = await db.get(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN type='video' THEN 1 ELSE 0 END) as video_count,
        SUM(CASE WHEN type='audio' THEN 1 ELSE 0 END) as audio_count,
        SUM(CASE WHEN type='image' THEN 1 ELSE 0 END) as image_count,
        SUM(size) as total_size,
        SUM(CASE WHEN type='video' THEN duration ELSE 0 END) as total_duration
      FROM media
    `);
    res.json(stats);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Trigger crawl
router.post('/crawl', async (req, res) => {
  try {
    res.json({ status: 'Crawl started', message: 'Check server logs for progress' });

    // Run crawl in background
    (async () => {
      console.log('🔄 Manual crawl triggered');
      const mediaFiles = await crawlDirectory(MEDIA_PATH, true);
      console.log(`Found ${mediaFiles.length} media files`);

      for (const file of mediaFiles) {
        await indexMediaFile(file);
      }
      console.log('✓ Crawl complete');
    })();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Search media
router.get('/search/:query', async (req, res) => {
  try {
    const { type = 'all', limit = 20 } = req.query;
    const searchTerm = `%${req.params.query}%`;

    let sql = 'SELECT * FROM media WHERE filename LIKE ?';
    const params = [searchTerm];

    if (type !== 'all') {
      sql += ' AND type = ?';
      params.push(type);
    }

    sql += ` LIMIT ?`;
    params.push(parseInt(limit));

    const results = await db.all(sql, params);
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get directory structure
router.get('/directories', async (req, res) => {
  try {
    const dirs = await db.all('SELECT DISTINCT SUBSTR(filepath, 1, LENGTH(filepath) - LENGTH(SUBSTR(filepath, INSTR(filepath, "/") + 1))) as dir FROM media ORDER BY dir');
    res.json(dirs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
