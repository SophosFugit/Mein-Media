const fs = require('fs');
const path = require('path');
const mime = require('mime-types');
require('dotenv').config();

const db = require('./database');
const { extractMetadata } = require('./metadata');

const MEDIA_PATH = process.env.MEDIA_PATH || '/media';
const MEDIA_EXTENSIONS = [
  // Video
  '.mp4', '.mkv', '.avi', '.mov', '.flv', '.wmv', '.webm', '.m3u8',
  // Audio
  '.mp3', '.flac', '.aac', '.wav', '.ogg', '.m4a', '.wma',
  // Image
  '.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'
];

const isMediaFile = (filename) => {
  const ext = path.extname(filename).toLowerCase();
  return MEDIA_EXTENSIONS.includes(ext);
};

const crawlDirectory = async (dirPath, recursive = true) => {
  try {
    const files = fs.readdirSync(dirPath, { withFileTypes: true });
    let mediaFiles = [];

    for (const file of files) {
      const fullPath = path.join(dirPath, file.name);
      const relPath = path.relative(MEDIA_PATH, fullPath);

      try {
        if (file.isDirectory() && recursive) {
          const subFiles = await crawlDirectory(fullPath, recursive);
          mediaFiles = mediaFiles.concat(subFiles);
        } else if (file.isFile() && isMediaFile(file.name)) {
          mediaFiles.push(fullPath);
        }
      } catch (err) {
        console.warn(`⚠ Error processing ${fullPath}:`, err.message);
      }
    }

    return mediaFiles;
  } catch (err) {
    console.error(`✗ Error crawling ${dirPath}:`, err.message);
    return [];
  }
};

const indexMediaFile = async (filepath) => {
  try {
    const stats = fs.statSync(filepath);
    const filename = path.basename(filepath);
    const ext = path.extname(filename).toLowerCase();
    const mimetype = mime.lookup(filepath) || 'application/octet-stream';

    // Determine media type
    let type = 'unknown';
    if (mimetype.startsWith('video')) type = 'video';
    else if (mimetype.startsWith('audio')) type = 'audio';
    else if (mimetype.startsWith('image')) type = 'image';

    // Extract metadata if available
    let metadata = {};
    try {
      metadata = await extractMetadata(filepath);
    } catch (err) {
      console.warn(`⚠ Could not extract metadata for ${filename}`);
    }

    // Insert or update in database
    const sql = `
      INSERT INTO media (filepath, filename, type, mimetype, size, duration, width, height, codec_video, codec_audio, bitrate, last_scanned)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(filepath) DO UPDATE SET
        size = excluded.size,
        duration = excluded.duration,
        width = excluded.width,
        height = excluded.height,
        codec_video = excluded.codec_video,
        codec_audio = excluded.codec_audio,
        bitrate = excluded.bitrate,
        last_scanned = excluded.last_scanned,
        updated_at = CURRENT_TIMESTAMP
    `;

    await db.run(sql, [
      filepath,
      filename,
      type,
      mimetype,
      stats.size,
      metadata.duration || null,
      metadata.width || null,
      metadata.height || null,
      metadata.codec_video || null,
      metadata.codec_audio || null,
      metadata.bitrate || null
    ]);

    return { filepath, filename, type, size: stats.size, ...metadata };
  } catch (err) {
    console.error(`✗ Error indexing ${filepath}:`, err.message);
    return null;
  }
};

const fullCrawl = async () => {
  console.log(`\n📡 Starting media crawl from: ${MEDIA_PATH}`);
  console.log('=' .repeat(50));

  try {
    // Check if media path exists
    if (!fs.existsSync(MEDIA_PATH)) {
      console.error(`✗ Media path does not exist: ${MEDIA_PATH}`);
      console.error('Please set MEDIA_PATH in .env');
      process.exit(1);
    }

    // Initialize database
    await db.init();

    // Crawl all media files
    console.log('🔍 Crawling directories...');
    const mediaFiles = await crawlDirectory(MEDIA_PATH, true);
    console.log(`✓ Found ${mediaFiles.length} media files`);

    // Index each file
    console.log('\n📝 Indexing files...');
    let indexed = 0;
    for (let i = 0; i < mediaFiles.length; i++) {
      const file = mediaFiles[i];
      const result = await indexMediaFile(file);
      if (result) {
        indexed++;
        if ((i + 1) % 10 === 0) {
          console.log(`  Progress: ${i + 1}/${mediaFiles.length}`);
        }
      }
    }

    console.log(`\n✓ Indexing complete: ${indexed}/${mediaFiles.length} files`);

    // Get statistics
    const stats = await db.get(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN type='video' THEN 1 ELSE 0 END) as video_count,
        SUM(CASE WHEN type='audio' THEN 1 ELSE 0 END) as audio_count,
        SUM(CASE WHEN type='image' THEN 1 ELSE 0 END) as image_count,
        SUM(size) as total_size
      FROM media
    `);

    console.log('\n📊 Library Statistics:');
    console.log(`  Total files: ${stats.total}`);
    console.log(`  Videos: ${stats.video_count || 0}`);
    console.log(`  Audio: ${stats.audio_count || 0}`);
    console.log(`  Images: ${stats.image_count || 0}`);
    console.log(`  Total size: ${formatBytes(stats.total_size || 0)}`);
    console.log('=' .repeat(50));

  } catch (err) {
    console.error('✗ Crawl error:', err);
    process.exit(1);
  }
};

const formatBytes = (bytes) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};

if (require.main === module) {
  fullCrawl().catch(console.error);
}

module.exports = {
  crawlDirectory,
  indexMediaFile,
  isMediaFile
};
