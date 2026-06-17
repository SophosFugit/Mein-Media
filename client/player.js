// Keyboard shortcuts for player
document.addEventListener('keydown', (e) => {
  const modal = document.getElementById('playerModal');
  if (modal.classList.contains('hidden')) return;

  const videoPlayer = document.getElementById('videoPlayer');
  const audioPlayer = document.getElementById('audioPlayer');
  const currentPlayer = videoPlayer.style.display !== 'none' ? videoPlayer : audioPlayer;

  switch (e.key) {
    case ' ':
      e.preventDefault();
      if (currentPlayer.paused) {
        currentPlayer.play();
      } else {
        currentPlayer.pause();
      }
      break;
    case 'Escape':
      closePlayer();
      break;
    case 'f':
      if (videoPlayer.style.display !== 'none') {
        if (!document.fullscreenElement) {
          videoPlayer.requestFullscreen().catch(() => {});
        } else {
          document.exitFullscreen();
        }
      }
      break;
    case 'ArrowRight':
      currentPlayer.currentTime = Math.min(currentPlayer.duration, currentPlayer.currentTime + 5);
      break;
    case 'ArrowLeft':
      currentPlayer.currentTime = Math.max(0, currentPlayer.currentTime - 5);
      break;
  }
});

// Close modal on background click
document.getElementById('playerModal').addEventListener('click', (e) => {
  if (e.target.id === 'playerModal') {
    closePlayer();
  }
});
