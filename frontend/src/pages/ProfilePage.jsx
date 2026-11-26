import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import "./ProfilePage.css";
import { API_BASE_URL } from "../api";

const avatarImages = {
  avatar1: "/avatars/avatar1.svg",
  avatar2: "/avatars/avatar2.svg",
  avatar3: "/avatars/avatar3.svg",
  avatar4: "/avatars/avatar4.svg",
};



function readUser() {
  try {
    return JSON.parse(localStorage.getItem("user")) || null;
  } catch {
    return null;
  }
}

function ProfilePage() {

  const user = readUser();
  const navigate = useNavigate();
  const [changingPassword, setChangingPassword] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState(user?.avatar || "avatar1");
  const [name, setName] = useState(user?.name || "");
  const [email,setemail] = useState(user?.email || "");
  const [saving, setSaving] = useState(false);

  async function handleChangePassword() {
    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Please log in again to change your password.");
      return;
    }

    setChangingPassword(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/change-password/request-otp`, {
        method: "POST",
        headers: { Authorization: "Bearer " + token },
      });
      const data = await response.json();

      if (!response.ok) {
        toast.error(data.message || "Could not send a verification code.");
        return;
      }

      sessionStorage.setItem("passwordChangeFlow", "true");
      sessionStorage.removeItem("passwordChangeOtpVerified");
      navigate("/otp-verification", {
        state: {
          purpose: "change-password",
          email: data.email || user.email,
        },
      });
    } catch (error) {
      toast.error("Could not connect to the server: " + error.message);
    } finally {
      setChangingPassword(false);
    }
  }

  async function handleSave(event) {
    event.preventDefault();

    const token = localStorage.getItem("token");
    if (!token) {
      toast.error("Please log in again to update your profile.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/profile`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: name.trim(), avatar: selectedAvatar , email:email }),
      });
      const data = await response.json();

      if (!response.ok) {
        toast.error(data.message || "Could not update your profile.");
        return;
      }

      localStorage.setItem("user", JSON.stringify(data.user));
      window.dispatchEvent(new Event("auth-change"));
      toast.success("Your profile was updated successfully!");
    } catch (error) {
      toast.error(`Could not connect to the server: ${error.message}`);
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    setName(user?.name || "");
    setSelectedAvatar(user?.avatar || "avatar1");
  }

  if (!user) {
    return (
      <main className="profile-page">
        <section className="profile-card profile-message-card">
          <span className="profile-kicker">YOUR ACCOUNT</span>
          <h1>Please log in</h1>
          <p>You need to log in to view and edit your profile.</p>
        </section>
      </main>
    );
  }

  return (
    <main className="profile-page">
      <div className="profile-shell">
        <header className="profile-page-heading">
          <span className="profile-kicker">ACCOUNT SETTINGS</span>
          <h1>Your profile</h1>
          <p>Manage your personal details and how you appear on Practo.</p>
        </header>

        <section className="profile-card">
          <div className="profile-card-heading">
            <div>
              <h2>Personal information</h2>
              <p>Update your name and profile picture.</p>
            </div>
            <span className="profile-heading-icon" aria-hidden="true">✦</span>
          </div>

          <form onSubmit={handleSave}>
            <div className="profile-avatar-section">
              <img
                className="profile-avatar-preview"
                src={avatarImages[selectedAvatar] || avatarImages.avatar1}
                alt="Selected profile avatar"
              />
              <div className="profile-avatar-copy">
                <strong>Profile picture</strong>
                <span>Choose an avatar that represents you.</span>
              </div>
            </div>

            <fieldset className="profile-avatar-fieldset">
              <legend>Choose an avatar</legend>
              <div className="profile-avatar-options">
                {Object.entries(avatarImages).map(([avatarName, imagePath]) => (
                  <button
                    key={avatarName}
                    type="button"
                    className={`profile-avatar-choice${
                      selectedAvatar === avatarName ? " selected" : ""
                    }`}
                    onClick={() => setSelectedAvatar(avatarName)}
                    aria-label={`Choose ${avatarName.replace("avatar", "avatar ")}`}
                    aria-pressed={selectedAvatar === avatarName}
                  >
                    <img src={imagePath} alt="" />
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="profile-form-fields">
              <label className="profile-field" htmlFor="profile-name">
                <span>Full name</span>
                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  minLength={2}
                  maxLength={60}
                  autoComplete="name"
                  placeholder="Enter your name"
                  required
                />
              </label>

              <label className="profile-field" htmlFor="profile-email">
                 
                <input
                  id="profile-email"
                  type="email"
                  value={email}
                  onChange={(event) => setemail(event.target.value)}
                  aria-describedby="profile-email-note"
                />
                
              </label>
              <button
                className="profile-change-password-button"
                type="button"
                onClick={handleChangePassword}
                disabled={changingPassword}
              >
                {changingPassword ? "Sending code…" : "Change password"}
              </button>
              
            </div>

            <div className="profile-form-actions">
              <button
                className="profile-button profile-button-secondary"
                type="button"
                onClick={handleCancel}
                disabled={saving}
              >
                Cancel
              </button>
              <button
                className="profile-button profile-button-primary"
                type="submit"
                disabled={saving}
              >
                {saving ? "Saving…" : "Save changes"}
                {!saving && <span aria-hidden="true">→</span>}
              </button>
            </div>
            
          </form>
        </section>

        <p className="profile-privacy-note">
          <span aria-hidden="true">✳</span>
          Your personal information is kept private and secure.
        </p>
         
      </div>
    </main>
  
  );
}

export default ProfilePage;
