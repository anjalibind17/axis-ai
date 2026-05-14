import { Routes, Route } from "react-router-dom";

// pages
import Home from "./pages/Home";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import ReportsPage from "./pages/HistoryPage";
import SsoCallback from "./pages/SsoCallback";

// components / modules
import ChatPage from "./components/chat/ChatPage";
import ResumePage from "./components/resume/ResumePage";
import RoadmapPage from "./components/roadmap/RoadmapPage";
import InterviewPreparationDashboard from "./interview/InterviewPreparationDashboard";
import InterviewPage from "./interview/InterviewPage";
import InterviewReport from "./interview/InterviewReport";
import CodingInterviewReport from "./interview/CodingInterviewReport";

// routes
import ProtectedRoute from "./routes/ProtectedRoute";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/login/sso-callback" element={<SsoCallback />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/signup/sso-callback" element={<SsoCallback />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/chat"
        element={
          <ProtectedRoute>
            <ChatPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/resume"
        element={
          <ProtectedRoute>
            <ResumePage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/roadmap"
        element={
          <ProtectedRoute>
            <RoadmapPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/interview-preparation"
        element={
          <ProtectedRoute>
            <InterviewPreparationDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/interview"
        element={
          <ProtectedRoute>
            <InterviewPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/interview/setup"
        element={
          <ProtectedRoute>
            <InterviewPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/interview/room/:sessionId"
        element={
          <ProtectedRoute>
            <InterviewPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/interview/coding/report/:sessionId"
        element={
          <ProtectedRoute>
            <CodingInterviewReport />
          </ProtectedRoute>
        }
      />

      <Route
        path="/interview/report/:sessionId"
        element={
          <ProtectedRoute>
            <InterviewReport />
          </ProtectedRoute>
        }
      />

      <Route
        path="/history"
        element={
          <ProtectedRoute>
            <ReportsPage />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}
