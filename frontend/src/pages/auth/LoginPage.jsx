import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import "./auth.css";
import GoogleSignInButton from "./GoogleSignInButton";
import { API_BASE_URL } from "../../api";

function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading , setloading] = useState(false)

  const Navigate = useNavigate();
  const handleGoogleCredential = useCallback(async (credential) => {
    setloading(true);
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
      Navigate("/");
    } catch (error) {
      toast.error(`Cannot connect to server: ${error.message}`);
    } finally {
      setloading(false);
    }
  }, [Navigate]);
  const Handlesubmite = async (e) => {
    e.preventDefault();
    setloading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();

      toast.success(data.message);
      if (!response.ok) {
        toast.error(data.message || "Login failed.");
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      window.dispatchEvent(new Event("auth-change"));
      Navigate("/");
    } catch (error) {
      toast.error(`Cannot connect to server: ${error.message}`);
    }finally{
      setloading(false)
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={Handlesubmite}>
        <h2>Welcome Back</h2>
        <p className="auth-subtitle">Login to manage your appointments</p>

        <input
          className="auth-input"
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <input
          className="auth-input"
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

      

        <button className="auth-button" type="submit" disabled={loading}>
          {loading ? "Signing in..." : "Login"}
        </button>

        <div className="auth-divider"><span>or continue with</span></div>
        <GoogleSignInButton onCredential={handleGoogleCredential} disabled={loading} />

        <p className="auth-switch">
          New here? <Link to="/register">Create account</Link>
        </p> <span>   <p className="auth-switch">
          <Link to="/forgot-password">Forgot password?</Link>
        </p></span>
         
      </form>
    </div>
  );
}

export default LoginPage;
