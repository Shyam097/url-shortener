const Url = require('../models/Url');
const generateShortCode = require('../utils/generateShortCode');

// These filenames are served as real static files from /public (see server.js),
// so a custom short code can't be allowed to reuse them — it would be
// permanently unreachable, shadowed by the static file of the same name.
const RESERVED_CODES = ['index.html', 'styles.css', 'script.js', 'favicon.ico', 'api'];

// @desc    Create a short URL
// @route   POST /api/shorten
const createShortUrl = async (req, res) => {
  const { originalUrl, customCode } = req.body;

  if (!originalUrl) {
    return res.status(400).json({ message: 'originalUrl is required' });
  }

  // Basic URL format validation
  try {
    new URL(originalUrl);
  } catch {
    return res.status(400).json({ message: 'Invalid URL format' });
  }

  try {
    // If the same URL was already shortened, return the existing code
    const existing = await Url.findOne({ originalUrl });
    if (existing) {
      return res.status(200).json({
        shortCode: existing.shortCode,
        shortUrl: `${process.env.BASE_URL}/${existing.shortCode}`,
        clicks: existing.clicks,
      });
    }

    let shortCode = customCode;

    if (shortCode) {
      if (RESERVED_CODES.includes(shortCode.toLowerCase())) {
        return res.status(400).json({ message: `"${shortCode}" is reserved and can't be used as a custom tag` });
      }
      // If the user requested a custom code, make sure it isn't taken
      const codeTaken = await Url.findOne({ shortCode });
      if (codeTaken) {
        return res.status(409).json({ message: 'Custom code already in use' });
      }
    } else {
      // Otherwise generate a random code, retrying on the rare collision
      let isUnique = false;
      while (!isUnique) {
        shortCode = generateShortCode(6);
        const codeExists = await Url.findOne({ shortCode });
        if (!codeExists) isUnique = true;
      }
    }

    const url = await Url.create({ originalUrl, shortCode });

    res.status(201).json({
      shortCode: url.shortCode,
      shortUrl: `${process.env.BASE_URL}/${url.shortCode}`,
      clicks: url.clicks,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Redirect to the original URL & count the click
// @route   GET /:shortCode
const redirectToUrl = async (req, res) => {
  try {
    const { shortCode } = req.params;
    const url = await Url.findOne({ shortCode });

    if (!url) {
      return res.status(404).json({ message: 'Short URL not found' });
    }

    url.clicks += 1;
    await url.save();

    return res.redirect(url.originalUrl);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get stats (clicks, created date) for a short code
// @route   GET /api/urls/:shortCode/stats
const getUrlStats = async (req, res) => {
  try {
    const url = await Url.findOne({ shortCode: req.params.shortCode });
    if (!url) {
      return res.status(404).json({ message: 'Short URL not found' });
    }
    res.status(200).json(url);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// @desc    Get all shortened URLs
// @route   GET /api/urls
const getAllUrls = async (req, res) => {
  try {
    const urls = await Url.find().sort({ createdAt: -1 });
    res.status(200).json(urls);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

module.exports = { createShortUrl, redirectToUrl, getUrlStats, getAllUrls };
