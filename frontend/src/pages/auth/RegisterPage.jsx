import { useCallback, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import "./auth.css";
import GoogleSignInButton from "./GoogleSignInButton";
import { API_BASE_URL } from "../../api";

function RegisterPage() {
  const avatarOptions = ["avatar1", "avatar2", "avatar3", "avatar4"];

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
    const [confirmpassword, setconfirmPassword] = useState("");
  const [avatar, setAvatar] = useState("avatar1");
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleGoogleCredential = useCallback(async (credential) => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential }),
      });
      const data = await response.json();
      if (!response.ok) {
        toast.error(data.message || "Google sign-in failed.");
        return;
      }
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      window.dispatchEvent(new Event("auth-change"));
      navigate("/");
    } catch (error) {
      toast.error(`Cannot connect to server: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, email, password, confirmpassword, avatar }),
      });

      const data = await response.json();
      if (!response.ok) {
        toast.error(data.message || "Registration failed.");
        return;
      }

      toast.success(data.message || "Account created. Verify your email.");

      navigate("/otp-verification", {
        state: { email: data.email || email.trim().toLowerCase() },
      });
    
    } catch (error) {
      toast.error(`Cannot connect to server: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h2>Create Account</h2>
        <p className="auth-subtitle">Join to book doctors easily</p>

        <input
          className="auth-input"
          type="text"
          placeholder="Full name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
        />

        <input
          className="auth-input"
          type="email"
          placeholder="Email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />

        <input
          className="auth-input"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
           <input
          className="auth-input"
          type="password"
          placeholder="Confirm Password"
          value={confirmpassword}
          onChange={(event) => setconfirmPassword(event.target.value)}
          required
        />

        <fieldset className="avatar-picker">
          <legend>Choose a profile avatar</legend>

          <div className="avatar-options">
            {avatarOptions.map((option) => (
              <label className="avatar-option" key={option}>
                <input
                  type="radio"
                  name="avatar"
                  value={option}
                  checked={avatar === option}
                  onChange={() => setAvatar(option)}
                />
                <img
                  src={`/avatars/${option}.svg`}
                  alt={`${option} profile avatar`}
                />
              </label>
            ))}
          </div>
        </fieldset>

        <button className="auth-button" type="submit" disabled={loading}>
          {loading ? "Registering..." : "Register"}
        </button>

        <div className="auth-divider"><span>or continue with</span></div>
        <GoogleSignInButton onCredential={handleGoogleCredential} disabled={loading} />

        <p className="auth-switch">
          Already registered? <Link to="/login">Login</Link>
        </p>
      </form>
    </div>
  );
}

export default RegisterPage;
