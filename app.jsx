import {
  BrowserRouter,
  Routes,
  Route
} from "react-router-dom";

import Login from "./pages/Login";
import Signup from "./pages/Signup";
import AdminDashboard from "./pages/AdminDashboard";
import LearnerDashboard from "./pages/LearnerDashboard";
import EmailLogs from "./pages/EmailLogs";
import AccessDenied from "./pages/AccessDenied";
import PrivateRoute from "./components/PrivateRoute";

function App() {
  return (
    <BrowserRouter>

      <Routes>

        <Route
          path="/"
          element={<Login />}
        />

        <Route
          path="/signup"
          element={<Signup />}
        />

        <Route
          path="/admin"
          element={
            <PrivateRoute role="admin">
              <AdminDashboard />
            </PrivateRoute>
          }
        />

        <Route
          path="/learner"
          element={
            <PrivateRoute role="learner">
              <LearnerDashboard />
            </PrivateRoute>
          }
        />

        <Route
          path="/emails"
          element={<EmailLogs />}
        />

        <Route
          path="/denied"
          element={<AccessDenied />}
        />

      </Routes>

    </BrowserRouter>
  );
}

export default App;