# Axis AI Premium Deployment Guide

## Recommended Hosting

- Frontend: Vercel
- Backend: Render
- Database: MongoDB Atlas
- Authentication: Clerk

This setup is the fastest way to deploy the project with minimal changes.

## 1. Deploy Backend on Render

1. Push the repository to GitHub.
2. Open Render and create a new `Web Service`.
3. Connect the GitHub repository.
4. Use these settings:

```text
Root Directory: backend
Build Command: npm install
Start Command: npm start
```

5. Add these environment variables:

```text
PORT=10000
CLIENT_URL=https://your-frontend-domain.vercel.app
MONGODB_URI=your_mongodb_atlas_connection_string
CLERK_SECRET_KEY=your_clerk_secret_key
GEMINI_API_KEY=your_gemini_api_key
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
GROQ_API_KEY=
GROQ_MODEL=llama-3.1-8b-instant
INNGEST_EVENT_KEY=
INNGEST_SIGNING_KEY=
```

6. Deploy and confirm the health route works:

```text
https://your-render-backend.onrender.com/api/health
```

## 2. Deploy Frontend on Vercel

1. Import the same GitHub repository into Vercel.
2. Configure the project with:

```text
Root Directory: frontend
Build Command: npm run build
Output Directory: dist
```

3. Add these environment variables:

```text
VITE_API_URL=https://your-render-backend.onrender.com/api
VITE_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
```

4. Deploy the frontend.

The included [vercel.json](/c:/Users/abind/Desktop/axis-ai-premium/axis-ai-premium/frontend/vercel.json) ensures React Router routes work after refresh.

## 3. Clerk Production Setup

In Clerk dashboard, update:

- allowed origins
- sign-in redirect URLs
- sign-up redirect URLs
- after sign-in URL
- after sign-up URL

Use your deployed Vercel frontend URL in those settings.

## 4. MongoDB Atlas

1. Create a cluster.
2. Create a database user.
3. Allow network access for your hosting provider or `0.0.0.0/0` during setup.
4. Copy the connection string into `MONGODB_URI`.

## 5. Important Notes

- The backend now supports multiple frontend origins in `CLIENT_URL` by comma-separating them.
- Example:

```text
CLIENT_URL=https://axis-ai.vercel.app,http://localhost:5173
```

- Keep the frontend pointing to `/api` on the deployed backend.
- Make sure Clerk keys are production keys, not development-only keys.

## 6. Quick Deploy Summary

```text
Frontend -> Vercel
Backend -> Render
Database -> MongoDB Atlas
Auth -> Clerk
```

## 7. Files Added for Deployment

- [render.yaml](/c:/Users/abind/Desktop/axis-ai-premium/axis-ai-premium/render.yaml)
- [frontend/vercel.json](/c:/Users/abind/Desktop/axis-ai-premium/axis-ai-premium/frontend/vercel.json)
- [backend/server.js](/c:/Users/abind/Desktop/axis-ai-premium/axis-ai-premium/backend/server.js)
