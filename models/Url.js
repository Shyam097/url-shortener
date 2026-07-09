const mongoose = require('mongoose');

// Schema for storing the original URL, its short code, and click stats
const urlSchema = new mongoose.Schema(
  {
    originalUrl: {
      type: String,
      required: [true, 'Original URL is required'],
      trim: true,
    },
    shortCode: {
      type: String,
      required: true,
      unique: true, // Every short code must be unique
      index: true,
    },
    clicks: {
      type: Number,
      default: 0, // Tracks how many times the short URL has been visited
    },
  },
  { timestamps: true } // Adds createdAt & updatedAt automatically
);

module.exports = mongoose.model('Url', urlSchema);
