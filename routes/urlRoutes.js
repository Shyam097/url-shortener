const express = require('express');
const router = express.Router();
const {
  createShortUrl,
  getUrlStats,
  getAllUrls,
} = require('../controllers/urlController');

// These are mounted under /api in server.js
router.post('/shorten', createShortUrl);
router.get('/urls', getAllUrls);
router.get('/urls/:shortCode/stats', getUrlStats);

module.exports = router;
