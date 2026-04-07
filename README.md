# Axis AI Premium

A premium full-stack AI career platform with:
- Clerk auth
- AI career chat
- Resume analysis
- Roadmap generation
- AI mock interview
- Dashboard + reports
- MongoDB-backed session history

## Current Structure

```text
backend/
  server.js
  src/
    config/
    controllers/
    inngest/
    middleware/
    models/
    routes/
    services/
    utils/
    validation/
frontend/
  src/
    components/
    context/
    interview/
    pages/
    routes/
    services/
```

## Run backend
1. cd backend
2. Create `.env` from `.env.example`
3. Fill `MONGODB_URI`, `CLERK_SECRET_KEY`, and at least one AI provider key
4. npm install
5. npm run dev

## Run frontend
1. cd frontend
2. Create `.env` from `.env.example`
3. npm install
4. npm run dev

## Notes
- Resume analysis supports PDF and DOCX.
- API base for frontend defaults to http://localhost:5000/api
- Clerk is used for protected routes and user-specific data.
- Interview routes now support session start, next-question, answer submission, session detail, report fetch, and deletion.

## Deployment
- Frontend is ready for Vercel.
- Backend is ready for Render.
- Use [DEPLOYMENT.md](/c:/Users/abind/Desktop/axis-ai-premium/axis-ai-premium/DEPLOYMENT.md) for the exact setup.
