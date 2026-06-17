const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const api = require('./api');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || 'localhost';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../client')));

// Initialize database
db.init();

// API Routes
app.use('/api', api);

// Serve media files
app.use('/media', express.static(process.env.MEDIA_PATH || '/media'));

// Catch-all for SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/index.html'));
});

// Error handling
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ error: err.message });
});

app.listen(PORT, HOST, () => {
  console.log(`✓ Mein Media server running at http://${HOST}:${PORT}`);
  console.log(`📁 Media path: ${process.env.MEDIA_PATH}`);
});
