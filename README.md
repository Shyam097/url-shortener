# URL Shortener API

A REST API that converts long URLs into short codes, redirects visitors, and tracks click counts. Built with Express + MongoDB (Mongoose).

## Folder Structure
```
url-shortener/
├── config/
│   └── db.js              # MongoDB connection
├── models/
│   └── Url.js              # Url schema (originalUrl, shortCode, clicks)
├── controllers/
│   └── urlController.js    # Business logic
├── routes/
│   └── urlRoutes.js        # /api routes
├── middleware/
│   └── errorHandler.js     # 404 + error formatting
├── utils/
│   └── generateShortCode.js
├── public/                 # Frontend — served automatically by Express
│   ├── index.html
│   ├── styles.css
│   └── script.js
├── server.js
├── package.json
└── .env.example
```

## Frontend
A "Dispatch Desk" UI lives in `public/` and is served automatically at `http://localhost:5000` once the server is running — no separate frontend server needed. It lets you paste a URL, tag it, copy the short link, and see a live "manifest" table of every link and its click count.

Because `express.static` is mounted **before** the `GET /:shortCode` redirect route in `server.js`, requests for `/`, `/styles.css`, and `/script.js` are served as real files, and anything else falls through to the short-code redirect logic. A small reserved-word check in `urlController.js` also stops a custom tag from accidentally reusing one of those filenames.

## Database Schema (Url)
| Field       | Type    | Notes                          |
|-------------|---------|---------------------------------|
| originalUrl | String  | required                        |
| shortCode   | String  | required, unique, indexed       |
| clicks      | Number  | default 0                       |
| createdAt   | Date    | auto (timestamps)                |
| updatedAt   | Date    | auto (timestamps)                |

## Setup Guide
1. `cd url-shortener`
2. `npm install`
3. Copy `.env.example` to `.env` and fill in your values:
   ```
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/url_shortener
   BASE_URL=http://localhost:5000
   ```
   - Local MongoDB: install MongoDB Community Server, or use `mongod` locally.
   - Or use MongoDB Atlas (cloud, free tier): create a cluster, get the connection string, paste it as `MONGO_URI`.
4. `npm run dev` (uses nodemon, auto-restarts) or `npm start`
5. Open `http://localhost:5000` in a browser to use the UI, or hit the API directly at the endpoints below

## API Endpoints

| Method | Endpoint                        | Description                          |
|--------|----------------------------------|---------------------------------------|
| POST   | /api/shorten                     | Create a short URL                    |
| GET    | /:shortCode                       | Redirect to original URL (counts click)|
| GET    | /api/urls/:shortCode/stats        | Get click stats for one short code    |
| GET    | /api/urls                         | List all shortened URLs               |

### POST /api/shorten
Request body:
```json
{
  "originalUrl": "https://www.google.com/search?q=nodejs",
  "customCode": "google1"
}
```
`customCode` is optional — omit it to get an auto-generated 6-character code.

Response (201):
```json
{
  "shortCode": "google1",
  "shortUrl": "http://localhost:5000/google1",
  "clicks": 0
}
```

### GET /:shortCode
Visiting `http://localhost:5000/google1` in a browser (or via curl -L) redirects (302) to the original URL and increments `clicks`.

### GET /api/urls/:shortCode/stats
Response:
```json
{
  "_id": "665f1c2e8f1b2c0012a34567",
  "originalUrl": "https://www.google.com/search?q=nodejs",
  "shortCode": "google1",
  "clicks": 3,
  "createdAt": "2026-07-08T10:00:00.000Z",
  "updatedAt": "2026-07-08T10:05:00.000Z"
}
```

## Testing with curl / Postman / Thunder Client

```bash
# 1. Create a short URL
curl -X POST http://localhost:5000/api/shorten \
  -H "Content-Type: application/json" \
  -d '{"originalUrl": "https://www.freecodecamp.org"}'

# 2. Visit/redirect (use -L to follow the redirect)
curl -L http://localhost:5000/<shortCode>

# 3. Check stats
curl http://localhost:5000/api/urls/<shortCode>/stats

# 4. List all
curl http://localhost:5000/api/urls
```
In Postman/Thunder Client: same methods/URLs/bodies as above, set `Content-Type: application/json` for the POST request.

## Notes / Edge Cases Handled
- Duplicate `originalUrl` submissions return the existing short code instead of creating a new one.
- Custom code collisions return `409 Conflict`.
- Invalid URL format returns `400`.
- Unknown short codes return `404`.
