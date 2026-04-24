# Hidden Word Duel (MEAN Stack)

A real-time 2-player word guessing game built with:

- **MongoDB** (optional; game works without it using file fallback persistence)
- **Express.js** + **Node.js** backend
- **Angular** frontend
- **Socket.IO** for real-time gameplay

## Project Structure

- `backend/` - Express + Socket.IO game server
- `frontend/` - Angular client app

---

## Prerequisites

- Node.js (LTS recommended)
- npm
- (Optional) MongoDB if you want DB persistence

---

## Backend Setup

1. Open terminal in `backend/`
2. Install dependencies:
   ```bash
   npm install
   ```
3. Create env file from template:
   - Copy `backend/.env.example` to `backend/.env`
4. Update env values if needed:
   - `PORT=4000`
   - `CLIENT_URL=http://localhost:4200`
   - `TICK_SECONDS=5`
   - `ROUNDS_TO_WIN=3`
   - `MONGO_URI=` (optional)
5. Start backend:
   ```bash
   npm run dev
   ```

Backend runs on: `http://localhost:4000`

---

## Frontend Setup

1. Open terminal in `frontend/`
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start frontend:
   ```bash
   npm start
   ```

Frontend runs on: `http://localhost:4200`

---

## Run Both (Quick Start)

Use two terminals:

- Terminal 1:
  ```bash
  cd backend
  npm install
  npm run dev
  ```

- Terminal 2:
  ```bash
  cd frontend
  npm install
  npm start
  ```

Then open `http://localhost:4200` in browser tabs/windows for players.

---

## How To Play

1. Open the app in **two browser tabs** (or two devices on same network).
2. Each player enters a username and clicks **Join Lobby**.
3. When 2 players join, a match starts automatically.
4. Every round uses a hidden word:
   - You see masked letters (`_ _ _ _`)
   - Game runs in ticks (default 5 seconds each)
5. On each tick, each player can submit **one full-word guess**.
6. If no one is correct in that tick, one random hidden letter is revealed.
7. Round ends when:
   - someone guesses the word correctly, or
   - all letters are revealed (draw for that round)
8. Winner of round gets 1 point.
9. Match ends when a player reaches `ROUNDS_TO_WIN` (default: 3).

---

## Notes

- If `MONGO_URI` is not set or DB is unavailable, round snapshots are stored in local fallback file storage.
- Socket reconnect is supported; players can rejoin lobby after reconnect.
- Backend CORS expects `CLIENT_URL` (default `http://localhost:4200`).

---

## Available Scripts

### Backend (`backend/package.json`)

- `npm run dev` - start with nodemon
- `npm start` - start with node
- `npm test` - placeholder test command

### Frontend (`frontend/package.json`)

- `npm start` - Angular dev server
- `npm run build` - production build
- `npm test` - run tests
