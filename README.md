# LinkShrink – Universal URL Shortener

A full-stack URL shortener built with a **React + Vite** frontend and a **Node.js + Express.js** backend using persistent local JSON storage. The frontend and backend run as separate services configured via environment variables.

## Project Structure

```text
LinkShrink/
├── backend/                  # Node.js + Express API & redirect service
│   ├── data/                 # Local JSON storage (created automatically)
│   ├── src/
│   │   ├── config/env.js     # Environment configuration loader
│   │   ├── routes/urlRoutes.js
│   │   ├── storage/jsonStore.js
│   │   ├── utils/
│   │   │   ├── codeGenerator.js
│   │   │   └── urlValidator.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/api.test.js
│   ├── .env
│   ├── .env.example
│   └── package.json
├── frontend/                 # React + Vite dark-themed UI
│   ├── src/
│   │   ├── api/urlApi.js
│   │   ├── components/
│   │   ├── utils/formatters.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env
│   ├── .env.example
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── package.json              # Convenience workspace scripts
└── README.md
```

## Prerequisites

- **Node.js** v18+ (tested with v24.15.0)
- **npm** v9+

## Environment Variables

Both services come with `.env.example` and preconfigured local `.env` files.

### Backend (`backend/.env`)

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `5000` | Port for the Express server |
| `BASE_URL` | `http://localhost:5000` | Public base URL used when building short URLs |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed frontend origin(s), comma-separated |
| `DATA_FILE` | `./data/urls.json` | Path to the persistent JSON storage file |
| `SHORT_CODE_LENGTH` | `7` | Length of generated Base62 short codes |

### Frontend (`frontend/.env`)

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `http://localhost:5000` | Base URL of the backend API service |

## Setup & Running Locally

### 1. Install dependencies

From the project root:

```bash
npm run install:backend
npm run install:frontend
```

*(Or run `npm install` separately inside `backend/` and `frontend/`.)*

### 2. Start the Backend Service

Open Terminal 1:

```bash
cd backend
npm run dev
```

Or from the root directory:

```bash
npm run dev:backend
```

The backend API will run at `http://localhost:5000`.

### 3. Start the Frontend Service

Open Terminal 2:

```bash
cd frontend
npm run dev
```

Or from the root directory:

```bash
npm run dev:frontend
```

The React + Vite frontend will run at `http://localhost:5173`.

## Available npm Scripts

### Backend (`backend/package.json`)
- `npm run dev` – Start backend with `node --watch`
- `npm start` – Start backend in standard mode
- `npm test` – Run backend unit and API integration tests (`node --test`)

### Frontend (`frontend/package.json`)
- `npm run dev` – Start Vite development server
- `npm run build` – Build production bundle to `frontend/dist`
- `npm run preview` – Preview the production build locally

## API Endpoints

- `GET /api/health` – Check backend availability (`200 OK`)
- `POST /api/shorten` – Validate an HTTP/HTTPS URL and create a unique short code (`201 Created` / `400 Bad Request`)
  - Body: `{ "url": "https://example.com" }`
- `GET /api/urls` – Return all saved URL mappings sorted newest first (`200 OK`)
- `GET /:code` – Redirect (`302`) to the original URL, or return `404 Not Found` for unknown short codes
