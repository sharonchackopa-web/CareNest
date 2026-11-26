import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import "./DocterEditPage.css";
import { toast } from "react-toastify";
import { API_BASE_URL } from "../api";

const emptyProfile = {
  name: "",
  email: "",
  specialty: "",
  experienceYears: 0,
  clinicName: "",
  consultationFee: 0,
  bio: "",
};

function readUser() {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
}

function DoctorProfilePage() {
  const [user] = useState(readUser);
  const [profile, setProfile] = useState(emptyProfile);
  const [loading, setLoading] = useState(() => Boolean(user?.id && user.role === "doctor"));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!user?.id || user.role !== "doctor") {
      return;
    }

    async function loadProfile() {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/docters/${encodeURIComponent(user.id)}`
        );
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Could not load doctor profile.");
        }

        setProfile({ ...emptyProfile, ...data.doctor });
      } catch (error) {
        setMessage(error.message);
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, [user]);

  function handleChange(event) {
    const { name, value } = event.target;
    setProfile((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/api/auth/doctor-profile`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: profile.name.trim(),
            specialty: profile.specialty.trim(),
            experienceYears: Number(profile.experienceYears),
            clinicName: profile.clinicName.trim(),
            consultationFee: Number(profile.consultationFee),
            bio: profile.bio.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not save doctor profile.");
      }

      toast.success("Doctor profile saved successfully.");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  if (!user || user.role !== "doctor") {
    return (
      <main className="doctor-profile-page">
        <section className="doctor-profile-card">
          <h1>Doctor access only</h1>
          <p>Please sign in with a doctor account to view this page.</p>
          <Link to="/login">Go to login</Link>
        </section>
      </main>
    );
  }

  if (loading) {
    return (
      <main className="doctor-profile-page">
        <section className="doctor-profile-card">
          <p>Loading doctor profile…</p>
        </section>
      </main>
    );
  }

  return (
    <main className="doctor-profile-page">
      <section className="doctor-profile-shell">
        <header className="doctor-profile-heading">
          <p>DOCTOR ACCOUNT</p>
          <h1>Edit your professional profile</h1>
          <span>Keep your information up to date for patients.</span>
        </header>

        <form className="doctor-profile-card" onSubmit={handleSubmit}>
          <div className="doctor-profile-section-heading">
            <div>
              <h2>Professional information</h2>
              <p>Your professional details appear on your doctor profile.</p>
            </div>
            <span className="doctor-profile-badge">Doctor</span>
          </div>

          <div className="doctor-profile-grid">
            <label>
              Full name
              <input
                name="name"
                value={profile.name || ""}
                onChange={handleChange}
                required
                minLength={2}
                maxLength={60}
              />
            </label>

            <label>
              Email address
              <input value={profile.email || ""} readOnly />
            </label>

            <label>
              Specialty
              <input
                name="specialty"
                value={profile.specialty || ""}
                onChange={handleChange}
                placeholder="e.g. Cardiology"
              />
            </label>

            <label>
              Years of experience
              <input
                name="experienceYears"
                type="number"
                min="0"
                value={profile.experienceYears ?? 0}
                onChange={handleChange}
              />
            </label>

            <label>
              Clinic name
              <input
                name="clinicName"
                value={profile.clinicName || ""}
                onChange={handleChange}
                placeholder="Clinic or hospital"
              />
            </label>

            <label>
              Consultation fee
              <input
                name="consultationFee"
                type="number"
                min="0"
                value={profile.consultationFee ?? 0}
                onChange={handleChange}
              />
            </label>

            <label className="doctor-profile-bio">
              About you
              <textarea
                name="bio"
                rows="5"
                maxLength="1000"
                value={profile.bio || ""}
                onChange={handleChange}
                placeholder="Write a short introduction for patients"
              />
            </label>
          </div>

          {message && (
            <p className="doctor-profile-message" aria-live="polite">
              {message}
            </p>
          )}

          <div className="doctor-profile-actions">
            <Link to="/doctor-dashboard" className="doctor-profile-cancel">
              Back to dashboard
            </Link>
            <button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save profile"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}

export default DoctorProfilePage;
