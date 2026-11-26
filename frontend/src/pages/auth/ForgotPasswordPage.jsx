import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import "./auth.css";
import { API_BASE_URL } from "../../api";

function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/auth/forgot-password`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.message || "Could not request a reset code.");
        return;
      }

      toast.success(data.message);
      navigate("/reset-password", { state: { email: email.trim().toLowerCase() } });
    } catch (error) {
      toast.error(`Cannot connect to server: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h2>Forgot password?</h2>
        <p className="auth-subtitle">
          Enter your email and we’ll send a password reset code if an account
          exists.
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

        <button className="auth-button" type="submit" disabled={loading}>
          {loading ? "Sending..." : "Send reset code"}
        </button>

        <p className="auth-switch">
          Remember your password? <Link to="/login">Log in</Link>
        </p>
      </form>
    </main>
  );
}

export default ForgotPasswordPage;
