// const express = require('express');
// const cors = require('cors');
// const dotenv = require('dotenv');
// const connectDB = require('./src/config/db');
// const errorMiddleware = require('./src/middleware/errorMiddleware');

// dotenv.config();
// connectDB();

// const app = express();
// app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
// app.use(express.json({ limit: '10mb' }));
// app.use(express.urlencoded({ extended: true }));



// app.use('/api/auth', require('./src/routes/authRoutes'));
// app.use('/api/chat', require('./src/routes/chatRoutes'));
// app.use('/api/resume', require('./src/routes/resumeRoutes'));
// app.use('/api/roadmap', require('./src/routes/roadmapRoutes'));
// app.use('/api/interview', require('./src/routes/interviewRoutes'));
// app.use('/api/reports', require('./src/routes/reportRoutes'));

// app.use(errorMiddleware);

// const PORT = process.env.PORT || 5000;
// app.listen(PORT, () => console.log(`Server listening on ${PORT}`));

const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { clerkMiddleware } = require('@clerk/express');
const connectDB = require('./src/config/db');
const errorMiddleware = require('./src/middleware/errorMiddleware');
const { inngestHandler, hasInngest } = require('./src/inngest');

dotenv.config();
connectDB();

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error('CORS origin not allowed'));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Clerk middleware must come before routes
app.use(clerkMiddleware());
app.get("/", (req, res) => {
  res.send("Axis AI Backend is running 🚀");
});
app.get('/api/health', (_req, res) =>
  res.json({ ok: true, message: 'Axis AI backend running' })
);


app.use('/api/auth', require('./src/routes/authRoutes'));
app.use('/api/chat', require('./src/routes/chatRoutes'));
app.use('/api/resume', require('./src/routes/resumeRoutes'));
app.use('/api/roadmap', require('./src/routes/roadmapRoutes'));
app.use('/api/interview', require('./src/routes/interviewRoutes'));
app.use('/api/mock-interview', require('./src/routes/mockInterviewRoutes'));
app.use('/api/reports', require('./src/routes/reportRoutes'));

if (hasInngest && inngestHandler) {
  app.use('/api/inngest', inngestHandler);
}

app.use(errorMiddleware);

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => console.log(`Server listening on ${PORT}`));

server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(
      `Port ${PORT} is already in use. Stop the existing server or set a different PORT in backend/.env.`
    );
    process.exit(1);
  }

  throw error;
});
