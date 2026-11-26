import RegisterPage from "./pages/auth/RegisterPage";
import LoginPage from "./pages/auth/LoginPage";
import { Route, Routes } from "react-router-dom";
import ProfilePage from "./pages/ProfilePage";
import { ToastContainer } from "react-toastify";
import HomePage from "./pages/HomePage";
import FindDoctorsPage from "./pages/FindDoctorsPage";
import MyAppointmentsPage from "./pages/MyAppointmentsPage";
import BookAppointmentPage from "./pages/BookAppointmentPage";
import Otpverification from "./pages/auth/OtpVerificationPage";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import DoctorDashboard from "./pages/DoctorDashboard.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import DoctorDetailsPage from "./pages/DoctorDetailsPage.jsx";
import Doceditpage from "./pages/DoctersEditpage.jsx";
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage";

import ChangePasswordPage from "./pages/ChangePasswordPage.jsx";
import "./App.css";

function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route path="/register" element={<RegisterPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/doctors" element={<FindDoctorsPage />} />
        <Route path="/my-appointment" element={<MyAppointmentsPage />} />
        <Route path="/book-appointment" element={<BookAppointmentPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/otp-verification" element={<Otpverification />} />
      

        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/change-password" element={<ChangePasswordPage />} />
        </Route>
        <Route element={<ProtectedRoute allowedRole="doctor" />}>
          <Route path="/doctor-dashboard" element={<DoctorDashboard />} />
        </Route>
        <Route element={<ProtectedRoute allowedRole="admin" />}>
          <Route path="/admin-dashboard" element={<AdminDashboard />} />
        </Route>
        <Route path="/doctors/:id" element={<DoctorDetailsPage />} />

        <Route element={<ProtectedRoute allowedRole="doctor" />}>
          <Route path="/docterProfileEditPage" element={<Doceditpage />} />
        </Route>
      </Routes>

      <ToastContainer position="top-center" autoClose={3000} />
    </>
  );
}

export default App;
