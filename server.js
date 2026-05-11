/**
 * server.js — AIBR Resort Express Server
 */

require('dotenv').config();

const express = require('express');
const path    = require('path');
const fs      = require('fs');

const app  = express();
const PORT = process.env.PORT || 3000;

function loadItems(filename) {
  const filepath = path.join(__dirname, 'data', filename);
  try {
    const raw  = fs.readFileSync(filepath, 'utf8');
    const json = JSON.parse(raw);
    return Array.isArray(json?.Result?.Items) ? json.Result.Items : [];
  } catch (err) {
    console.error(`[server] Failed to read ${filename}:`, err.message);
    return [];
  }
}


// GET /images
app.get('/images', (req, res) => {
  const imagesDir = path.join(__dirname, 'public', 'images');
  const ALLOWED = /\.(jpe?g|png|gif|webp|avif|svg)$/i;

  try {
    const files = fs.readdirSync(imagesDir)
      .filter(f => ALLOWED.test(f))
      .map(f => `/images/${f}`);

    return res.json(files); // ✅ return ONLY array
  } catch (err) {
    console.error('[GET /images] error:', err.message);
    return res.status(500).json([]);
  }
});

// Static files
app.use(express.static(path.join(__dirname, 'public')));

app.use((req, res) => {
  res.status(404).json({ success: false, error: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`\n🌴  AIBR Resort server running at http://localhost:${PORT}\n`);
});

module.exports = app;
