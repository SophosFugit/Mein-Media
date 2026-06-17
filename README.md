# Mein Media - Personal Media Library

A Node.js-based web application for crawling, indexing, and playing your personal media collection.

## Features

- 📡 **Recursive Media Crawler** - Automatically discovers all media files in your directories
- 🎬 **Multi-format Support** - Videos, audio, and images
- 🔍 **Smart Indexing** - Extracts metadata (duration, resolution, codecs, etc.)
- 🎯 **Advanced Filtering** - Filter by type, search by filename
- 🎮 **Built-in Player** - Stream videos, audio, and view images directly
- 📊 **Library Statistics** - Track total media, file counts, and storage size
- 💾 **SQLite Database** - Persistent local storage of media index
- 🌐 **Web Interface** - Beautiful responsive UI for browsing and playing media

## Requirements

- Node.js 14+
- FFmpeg (for metadata extraction) - [Install FFmpeg](https://ffmpeg.org/download.html)
- Your media files on a local/networked path

## Installation

1. Clone the repository:
```bash
git clone https://github.com/SophosFugit/Mein-Media.git
cd Mein-Media
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file from the example:
```bash
cp .env.example .env
```

4. Edit `.env` and set your media path:
```env
MEDIA_PATH=/path/to/your/media
PORT=3000
```

## Usage

### Start the server:
```bash
npm start
```

Then open `http://localhost:3000` in your browser.

### Initial crawl:

**Option 1: Via Web UI**
- Click the "↻ Crawl" button in the header

**Option 2: Via CLI**
```bash
npm run crawl
```

### Development mode with auto-reload:
```bash
npm run dev
```

## Project Structure

```
├── server/
│   ├── index.js          # Express server setup
│   ├── crawler.js        # Media discovery and crawling
│   ├── metadata.js       # FFmpeg metadata extraction
│   ├── database.js       # SQLite wrapper
│   └── api.js            # REST API endpoints
├── client/
│   ├── index.html        # Main web interface
│   ├── library.js        # Library logic and gallery
│   ├── player.js         # Media player functionality
│   └── styles.css        # Styling
└── package.json
```

## API Endpoints

### Get Media
- `GET /api/media` - List all media with pagination
  - Query params: `type`, `search`, `limit`, `offset`, `sort`

### Get Single Media
- `GET /api/media/:id` - Get metadata for a specific file

### Statistics
- `GET /api/stats` - Get library statistics

### Search
- `GET /api/search/:query` - Search for media by filename

### Crawl
- `POST /api/crawl` - Trigger a new crawl

### Directories
- `GET /api/directories` - Get list of indexed directories

## Keyboard Shortcuts

When a media player is open:

| Key | Action |
|-----|--------|
| **Space** | Play/Pause |
| **Escape** | Close Player |
| **F** | Fullscreen (video only) |
| **← →** | Seek ±5 seconds |

## Configuration

Edit `.env` to customize:

```env
# Media directory path
MEDIA_PATH=/path/to/your/media

# Server configuration
PORT=3000
HOST=localhost

# Database
DB_PATH=./media.db

# FFmpeg path (leave empty to auto-detect)
FFMPEG_PATH=

# Crawler settings
RECURSIVE_CRAWL=true
MAX_CONCURRENT_SCANS=5
```

## Performance Tips

- **Large Libraries**: Start with a smaller directory to test, then expand
- **Network Storage**: Local storage is faster than network drives
- **FFmpeg**: Having FFmpeg installed enables detailed metadata (duration, codecs, resolution)
- **Indexing**: Initial crawl may take time depending on library size

## Troubleshooting

### "Cannot find media path"
- Verify `MEDIA_PATH` in `.env` is correct and exists
- Ensure the path is readable by the Node process

### No metadata being extracted
- Install FFmpeg: `brew install ffmpeg` (macOS) or download from ffmpeg.org
- Set `FFMPEG_PATH` in `.env` if not auto-detected

### Database locked error
- Close other instances of the app
- Delete `media.db` and re-crawl to reset

### Cannot access from other machines
- Change `HOST` to `0.0.0.0` in `.env`
- Ensure firewall allows port 3000

## License

MIT

## Contributing

Contributions welcome! Feel free to submit issues and pull requests.
