let currentPage = 0;
const itemsPerPage = 20;
let currentType = 'all';
let currentSort = 'filename';
let currentSearch = '';
let isGridView = true;
let totalItems = 0;

const API_BASE = '/api';

const init = () => {
  loadLibrary();
  setupEventListeners();
  loadStats();
  setInterval(loadStats, 30000); // Refresh stats every 30s
};

const setupEventListeners = () => {
  // Filter buttons
  document.querySelectorAll('input[name="type"]').forEach(radio => {
    radio.addEventListener('change', (e) => {
      currentType = e.target.value;
      currentPage = 0;
      loadLibrary();
    });
  });

  // Search
  document.getElementById('searchBtn').addEventListener('click', () => {
    currentSearch = document.getElementById('searchInput').value;
    currentPage = 0;
    loadLibrary();
  });

  document.getElementById('searchInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      currentSearch = document.getElementById('searchInput').value;
      currentPage = 0;
      loadLibrary();
    }
  });

  // Crawl button
  document.getElementById('crawlBtn').addEventListener('click', () => {
    triggerCrawl();
  });

  // View buttons
  document.querySelectorAll('.view-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      isGridView = e.target.dataset.view === 'grid';
      const gallery = document.getElementById('mediaGallery');
      gallery.classList.toggle('grid-view', isGridView);
      gallery.classList.toggle('list-view', !isGridView);
    });
  });

  // Sort select
  document.getElementById('sortSelect').addEventListener('change', (e) => {
    currentSort = e.target.value;
    currentPage = 0;
    loadLibrary();
  });

  // Pagination
  document.getElementById('prevBtn').addEventListener('click', () => {
    if (currentPage > 0) {
      currentPage--;
      loadLibrary();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  document.getElementById('nextBtn').addEventListener('click', () => {
    if ((currentPage + 1) * itemsPerPage < totalItems) {
      currentPage++;
      loadLibrary();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
};

const loadLibrary = async () => {
  try {
    const offset = currentPage * itemsPerPage;
    const params = new URLSearchParams({
      type: currentType,
      limit: itemsPerPage,
      offset,
      sort: currentSort
    });

    if (currentSearch) {
      params.append('search', currentSearch);
    }

    const response = await fetch(`${API_BASE}/media?${params}`);
    const data = await response.json();

    totalItems = data.total;
    renderGallery(data.media);
    updatePagination();
  } catch (err) {
    console.error('Error loading library:', err);
    document.getElementById('mediaGallery').innerHTML = '<p>Error loading media</p>';
  }
};

const renderGallery = (media) => {
  const gallery = document.getElementById('mediaGallery');
  gallery.innerHTML = '';

  if (!media || media.length === 0) {
    gallery.innerHTML = '<p class="empty-state" style="grid-column: 1/-1; text-align: center; padding: 2rem; color: var(--text-secondary);">No media found</p>';
    return;
  }

  media.forEach(item => {
    const card = createMediaCard(item);
    gallery.appendChild(card);
  });
};

const createMediaCard = (media) => {
  const card = document.createElement('div');
  card.className = 'media-item';
  card.style.cursor = 'pointer';

  const typeEmoji = {
    video: '🎬',
    audio: '🎵',
    image: '🖼️'
  }[media.type] || '📄';

  const duration = media.duration ? formatDuration(media.duration) : '';
  const durationHTML = duration ? `<div class="media-duration">${duration}</div>` : '';

  card.innerHTML = `
    <div class="media-thumbnail">
      ${typeEmoji}
      ${durationHTML}
    </div>
    <div class="media-info">
      <div class="media-name">${escapeHtml(media.filename)}</div>
      <div class="media-meta">
        <span>${formatFileSize(media.size)}</span>
        <span class="media-type">${media.type}</span>
      </div>
    </div>
  `;

  card.addEventListener('click', () => {
    openPlayer(media);
  });

  return card;
};

const updatePagination = () => {
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const pageInfo = document.getElementById('pageInfo');
  pageInfo.textContent = `Page ${currentPage + 1} of ${totalPages || 1}`;

  document.getElementById('prevBtn').disabled = currentPage === 0;
  document.getElementById('nextBtn').disabled = (currentPage + 1) * itemsPerPage >= totalItems;
};

const loadStats = async () => {
  try {
    const response = await fetch(`${API_BASE}/stats`);
    const stats = await response.json();

    document.getElementById('statTotal').textContent = stats.total || 0;
    document.getElementById('statVideos').textContent = stats.video_count || 0;
    document.getElementById('statAudio').textContent = stats.audio_count || 0;
    document.getElementById('statImages').textContent = stats.image_count || 0;
    document.getElementById('statSize').textContent = formatFileSize(stats.total_size || 0);
  } catch (err) {
    console.error('Error loading stats:', err);
  }
};

const triggerCrawl = async () => {
  try {
    const btn = document.getElementById('crawlBtn');
    btn.disabled = true;
    btn.textContent = '⏳ Crawling...';

    const response = await fetch(`${API_BASE}/crawl`, { method: 'POST' });
    const result = await response.json();

    alert('Crawl started! Check server logs for progress.');

    // Reload stats after a delay
    setTimeout(() => {
      loadStats();
      loadLibrary();
      btn.disabled = false;
      btn.textContent = '↻ Crawl';
    }, 3000);
  } catch (err) {
    console.error('Error triggering crawl:', err);
    alert('Error starting crawl');
    btn.disabled = false;
    btn.textContent = '↻ Crawl';
  }
};

const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};

const formatDuration = (seconds) => {
  if (!seconds) return '';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
};

const escapeHtml = (text) => {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
};

const openPlayer = (media) => {
  window.currentMedia = media;
  const modal = document.getElementById('playerModal');
  modal.classList.remove('hidden');

  document.getElementById('modalTitle').textContent = escapeHtml(media.filename);
  displayPlayerInfo(media);
  loadMediaPlayer(media);
};

const closePlayer = () => {
  const modal = document.getElementById('playerModal');
  modal.classList.add('hidden');
  document.getElementById('videoPlayer').src = '';
  document.getElementById('audioPlayer').src = '';
  document.getElementById('imageViewer').src = '';
};

const loadMediaPlayer = (media) => {
  const videoPlayer = document.getElementById('videoPlayer');
  const audioPlayer = document.getElementById('audioPlayer');
  const imageViewer = document.getElementById('imageViewer');

  // Hide all players
  videoPlayer.style.display = 'none';
  audioPlayer.style.display = 'none';
  imageViewer.style.display = 'none';

  // Get relative path from filepath
  const relativePath = media.filepath.replace(/\\/g, '/');
  const src = `/media/${relativePath}`;

  if (media.type === 'video') {
    videoPlayer.src = src;
    videoPlayer.style.display = 'block';
  } else if (media.type === 'audio') {
    audioPlayer.src = src;
    audioPlayer.style.display = 'block';
  } else if (media.type === 'image') {
    imageViewer.src = src;
    imageViewer.style.display = 'block';
  }
};

const displayPlayerInfo = (media) => {
  const info = document.getElementById('playerInfo');
  let html = '';

  const addRow = (label, value) => {
    if (value) {
      html += `
        <div class="info-row">
          <span class="info-label">${label}:</span>
          <span class="info-value">${escapeHtml(String(value))}</span>
        </div>
      `;
    }
  };

  addRow('Type', media.type.toUpperCase());
  addRow('Filename', media.filename);
  addRow('Size', formatFileSize(media.size));
  if (media.duration) addRow('Duration', formatDuration(media.duration));
  if (media.width && media.height) addRow('Resolution', `${media.width}x${media.height}`);
  if (media.codec_video) addRow('Video Codec', media.codec_video);
  if (media.codec_audio) addRow('Audio Codec', media.codec_audio);
  if (media.bitrate) addRow('Bitrate', formatFileSize(media.bitrate) + '/s');

  info.innerHTML = html || '<p style="color: var(--text-secondary);">No additional information</p>';
};

window.closePlayer = closePlayer;
window.openPlayer = openPlayer;

document.addEventListener('DOMContentLoaded', init);
