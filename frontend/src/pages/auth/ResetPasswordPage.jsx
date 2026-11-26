import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import "./auth.css";
import { API_BASE_URL } from "../../api";

function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState(location.state?.email || "");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code, newPassword }),
      });
      const data = await response.json();

      if (!response.ok) {
        toast.error(data.message || "Could not reset your password.");
        return;
      }

      toast.success(data.message);
      navigate("/login", { replace: true });
    } catch (error) {
      toast.error(`Cannot connect to server: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h2>Reset your password</h2>
        <p className="auth-subtitle">
          Enter the 6-digit code from your email and choose a new password.
        </p>

        <input
          className="auth-input"
          type="email"
          placeholder="Email address"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
        />

        <input
          className="auth-input"
          type="text"
          placeholder="6-digit reset code"
          value={code}
          onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
          minLength={6}
          maxLength={6}
          required
        />

        <input
          className="auth-input"
          type="password"
          placeholder="New password (at least 8 characters)"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          autoComplete="new-password"
          minLength={8}
          required
        />

        <button className="auth-button" type="submit" disabled={loading}>
          {loading ? "Saving password..." : "Reset password"}
        </button>

        <p className="auth-switch">
          <Link to="/forgot-password">Request another code</Link>
        </p>
      </form>
    </main>
  );
}

export default ResetPasswordPage;
