require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const urlRoutes = require('./routes/urlRoutes');
const { redirectToUrl } = require('./controllers/urlController');
const { errorHandler, notFound } = require('./middleware/errorHandler');

connectDB();

const app = express();

app.use(cors());
app.use(express.json());

// All API routes are prefixed with /api
app.use('/api', urlRoutes);

// Serve the frontend (public/index.html, styles.css, script.js).
// This MUST come before the "/:shortCode" catch-all below, so that a request
// for e.g. /styles.css is served as a real file instead of being treated as
// a short code lookup.
app.use(express.static(path.join(__dirname, 'public')));

// Redirect route lives at the root level: GET /:shortCode
// (falls through here only if no static file matched above)
app.get('/:shortCode', redirectToUrl);

app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
