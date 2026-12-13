# DPI and NTAS

## Deploy to Render

The `render.yaml` Blueprint defines separate Node.js web services for the
frontend and API. In Render, create a Blueprint from this repository and select
the `dev` branch. Render will build and start each service from its own
directory.

The Blueprint connects the frontend to the backend and allows browser requests
from the deployed frontend origin. For local development, set
`frontend/.env.local` from `frontend/.env.example`; the backend allows
`http://localhost:3000` by default.

Packet data is kept in backend memory and is lost when the service restarts or
is redeployed. Uploaded captures are not persisted.

## Local commands

- `npm run client` starts the frontend development server.
- `npm run server` starts the backend in watch mode.
- `npm run build` builds the backend and frontend.
- `npm run start:backend` and `npm run start:frontend` start their production
  servers after building.

