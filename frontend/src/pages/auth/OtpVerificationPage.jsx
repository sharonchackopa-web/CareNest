import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import "./otp-verification.css";
import { API_BASE_URL } from "../../api";

const CODE_LENGTH = 6;
const OTP_VALIDITY_SECONDS = 10 * 60;

function readStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

function OtpVerificationPage() {
  const location = useLocation();
  const navigate = useNavigate();

  // Registration passes the email through route state. Password change uses
  // the signed-in account and keeps its flow marker if the page is refreshed.
  const passwordChangeFlow =
    location.state?.purpose === "change-password" ||
    sessionStorage.getItem("passwordChangeFlow") === "true";
  const storedUser = readStoredUser();
  const email = location.state?.email || (passwordChangeFlow ? storedUser?.email || "" : "");

  const [code, setCode] = useState(Array(CODE_LENGTH).fill(""));
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [secondsRemaining, setSecondsRemaining] = useState(OTP_VALIDITY_SECONDS);
  const inputs = useRef([]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsRemaining((remaining) => Math.max(remaining - 1, 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  const formattedTime = `${String(Math.floor(secondsRemaining / 60)).padStart(2, "0")}:${String(secondsRemaining % 60).padStart(2, "0")}`;

  function updateDigit(index, value) {
    const digit = value.replace(/\D/g, "").slice(-1);
    const nextCode = [...code];
    nextCode[index] = digit;

    setCode(nextCode);
    setMessage("");

    if (digit && index < CODE_LENGTH - 1) {
      inputs.current[index + 1]?.focus();
    }
  }

  function handleKeyDown(index, event) {
    if (event.key === "Backspace" && !code[index] && index > 0) {
      inputs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowLeft" && index > 0) {
      inputs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowRight" && index < CODE_LENGTH - 1) {
      inputs.current[index + 1]?.focus();
    }
  }

  function handlePaste(event) {
    const pastedCode = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, CODE_LENGTH);

    if (!pastedCode) return;

    event.preventDefault();

    setCode(
      Array.from({ length: CODE_LENGTH }, (_, index) => pastedCode[index] || "")
    );

    inputs.current[Math.min(pastedCode.length, CODE_LENGTH - 1)]?.focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const submittedCode = code.join("");

    if (submittedCode.length !== CODE_LENGTH) {
      setMessage("Enter all 6 digits to continue.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        passwordChangeFlow
          ? `${API_BASE_URL}/api/auth/change-password/verify-otp`
          : `${API_BASE_URL}/api/auth/verify-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(passwordChangeFlow && token ? { Authorization: "Bearer " + token } : {}),
          },
          body: JSON.stringify(
            passwordChangeFlow
              ? { code: submittedCode }
              : { email, code: submittedCode }
          ),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message || "Code verification failed.");
        return;
      }

      if (passwordChangeFlow) {
        sessionStorage.setItem("passwordChangeOtpVerified", "true");
        toast.success(data.message || "Code verified.");
        navigate("/change-password", {
          replace: true,
          state: { otpVerified: true },
        });
        return;
      }

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      window.dispatchEvent(new Event("auth-change"));

      toast.success(data.message || "Email verified successfully.");
      navigate("/", { replace: true });
    } catch (error) {
      setMessage(`Cannot connect to server: ${error.message}`);
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
  setResendLoading(true);
  setMessage("");

  try {
    const token = localStorage.getItem("token");
    const response = await fetch(
      passwordChangeFlow
        ? `${API_BASE_URL}/api/auth/change-password/request-otp`
        : `${API_BASE_URL}/api/auth/resend-otp`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(passwordChangeFlow && token ? { Authorization: "Bearer " + token } : {}),
        },
        body: JSON.stringify(passwordChangeFlow ? {} : { email }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      setMessage(data.message || "Could not resend the code.");
      return;
    }

    setCode(Array(CODE_LENGTH).fill(""));
    setSecondsRemaining(OTP_VALIDITY_SECONDS);
    inputs.current[0]?.focus();
    setMessage(data.message);
  } catch (error) {
    setMessage(`Cannot connect to server: ${error.message}`);
  } finally {
    setResendLoading(false);
  }
}

  if (!email) {
    return (
      <main className="otp-page">
        <section className="otp-card">
          <h1>Email information is missing</h1>
          <p>Please return to registration and try again.</p>
          <Link to={passwordChangeFlow ? "/profile" : "/register"}>{passwordChangeFlow ? "Back to profile" : "Back to registration"}</Link>
        </section>
      </main>
    );
  }

  const [emailName, emailDomain] = email.split("@");
  const maskedEmail = emailDomain
    ? `${emailName[0]}${"*".repeat(Math.max(emailName.length - 1, 3))}@${emailDomain}`
    : email;

  return (
    <main className="otp-page">
      <div className="otp-glow otp-glow-one" aria-hidden="true" />
      <div className="otp-glow otp-glow-two" aria-hidden="true" />

      <section className="otp-card" aria-labelledby="otp-title">
        <div className="otp-brand" aria-label="CareNest">
          CareNest<span className="otp-brand-dot">+</span>
        </div>

        <div className="otp-icon" aria-hidden="true">
          <svg viewBox="0 0 48 48" fill="none">
            <path
              d="M14 21v-5a10 10 0 0 1 20 0v5"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <rect
              x="10"
              y="20"
              width="28"
              height="21"
              rx="6"
              stroke="currentColor"
              strokeWidth="2.4"
            />
            <circle cx="24" cy="30" r="2.2" fill="currentColor" />
            <path
              d="M24 32v3"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </svg>
        </div>

        <p className="otp-eyebrow">{passwordChangeFlow ? "ACCOUNT SECURITY" : "ONE LAST STEP"}</p>
        <h1 id="otp-title">{passwordChangeFlow ? "Verify it’s you" : "Verify your email"}</h1>
        <p className="otp-description">
          {passwordChangeFlow
            ? "We sent a code to verify your password change:"
            : "We sent a 6-digit verification code to"}
        </p>

        <p className="otp-phone">
          {maskedEmail}{" "}
          <Link className="otp-edit" to={passwordChangeFlow ? "/profile" : "/register"}>
            Edit
          </Link>
        </p>

        <p className={`otp-expiry${secondsRemaining === 0 ? " is-expired" : ""}`} role="timer" aria-live="off">
          {secondsRemaining > 0
            ? `Code expires in ${formattedTime}`
            : "This code may have expired. Request a new one."}
        </p>

        <form onSubmit={handleSubmit}>
          <fieldset className="otp-fieldset">
            <legend>Enter verification code</legend>

            <div className="otp-inputs" onPaste={handlePaste}>
              {code.map((digit, index) => (
                <input
                  key={index}
                  ref={(element) => {
                    inputs.current[index] = element;
                  }}
                  className="otp-digit"
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  aria-label={`Digit ${index + 1} of ${CODE_LENGTH}`}
                  maxLength={1}
                  value={digit}
                  onChange={(event) =>
                    updateDigit(index, event.target.value)
                  }
                  onKeyDown={(event) => handleKeyDown(index, event)}
                />
              ))}
            </div>
          </fieldset>

      <p className="otp-resend">
  Didn’t receive a code?{" "}
  <button
    type="button"
    onClick={handleResendOtp}
    disabled={resendLoading || loading}
  >
    {resendLoading ? "Sending..." : "Resend code"}
  </button>
</p>

          <button className="otp-submit" type="submit" disabled={loading}>
            {loading ? "Verifying..." : passwordChangeFlow ? "Verify code" : "Verify & continue"}
            {!loading && <span aria-hidden="true"> →</span>}
          </button>

          <p className={`otp-message${message ? " is-visible" : ""}`} aria-live="polite">
            {message || " "}
          </p>
        </form>

        <div className="otp-secure">
          <span aria-hidden="true">✳</span> Your health details are always
          private and secure
        </div>
      </section>

      <footer className="otp-footer">
        Trusted care, every step of the way
      </footer>
    </main>
  );
}

export default OtpVerificationPage;
