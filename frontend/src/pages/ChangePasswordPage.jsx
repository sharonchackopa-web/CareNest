import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import "./ChangePasswordPage.css";
import { API_BASE_URL } from "../api";

function ChangePasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);

  const otpVerified =
    location.state?.otpVerified === true ||
    sessionStorage.getItem("passwordChangeOtpVerified") === "true";

  useEffect(() => {
    if (!otpVerified) {
      toast.info("Verify the email code before choosing a new password.");
      navigate("/profile", { replace: true });
    }
  }, [otpVerified, navigate]);

  async function handleSubmit(event) {
    event.preventDefault();

    if (newPassword.length < 8) {
      toast.error("Your new password must contain at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("The new passwords do not match.");
      return;
    }

    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Please log in again.");
      navigate("/login", { replace: true });
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/change-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ newPassword }),
      });
      const data = await response.json();

      if (!response.ok) {
        toast.error(data.message || "Could not change your password.");
        return;
      }

      sessionStorage.removeItem("passwordChangeFlow");
      sessionStorage.removeItem("passwordChangeOtpVerified");
      toast.success(data.message || "Password changed successfully.");
      navigate("/profile", { replace: true });
    } catch (error) {
      toast.error("Could not connect to the server: " + error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="change-password-page">
      <section className="change-password-card">
        <Link className="change-password-back" to="/profile">← Back to profile</Link>
        <div className="change-password-icon" aria-hidden="true">
          <svg viewBox="0 0 48 48" fill="none">
            <path d="M14 21v-5a10 10 0 0 1 20 0v5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/>
            <rect x="10" y="20" width="28" height="21" rx="6" stroke="currentColor" strokeWidth="2.5"/>
            <circle cx="24" cy="30" r="2.5" fill="currentColor"/>
            <path d="M24 32v3" stroke="currentColor" strokeWidth="2.5"/>
          </svg>
        </div>
        <p className="change-password-kicker">ACCOUNT SECURITY</p>
        <h1>Choose a new password</h1>
        <p className="change-password-description">
          Your email code is verified. Enter a new password for your CareNest account.
        </p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="new-password">New password</label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            placeholder="At least 8 characters"
            minLength={8}
            required
          />
          <label htmlFor="confirm-password">Confirm new password</label>
          <input
            id="confirm-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Enter the new password again"
            minLength={8}
            required
          />
          <p className="change-password-hint">Use at least 8 characters.</p>
          <button type="submit" disabled={saving || !otpVerified}>
            {saving ? "Saving password…" : "Save new password"}
          </button>
        </form>
        <p className="change-password-secure">Your password is hashed before it is saved.</p>
      </section>
    </main>
  );
}

export default ChangePasswordPage;
