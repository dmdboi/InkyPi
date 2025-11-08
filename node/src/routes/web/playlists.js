const express = require('express');
const router = express.Router();

// GET /playlists - Playlist management page
router.get('/', (req, res) => {
  const config = req.config;
  const playlistManager = config.getPlaylistManager();

  try {
    const playlists = playlistManager.toDict();
    res.render('playlists', {
      title: 'Playlists',
      playlists: playlists.playlists || [],
      activePlaylist: playlists.active_playlist || null,
      layout: 'inky'
    });
  } catch (error) {
    console.error('Error rendering playlists page:', error);
    res.status(500).render('error', {
      title: 'Error',
      error: error.message,
      layout: 'inky'
    });
  }
});

module.exports = router;