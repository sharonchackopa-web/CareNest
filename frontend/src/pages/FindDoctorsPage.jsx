import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import "./FindDoctorsPage.css";
import { API_BASE_URL } from "../api";

const avatarImages = {
  avatar1: "/avatars/avatar1.svg",
  avatar2: "/avatars/avatar2.svg",
  avatar3: "/avatars/avatar3.svg",
  avatar4: "/avatars/avatar4.svg",
};

function FindDoctorsPage() {
  const [doctors, setDoctors] = useState([]);
  const [searchText, setSearchText] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadDoctors() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/docters`, {
          signal: controller.signal,
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Could not load doctors.");
        }

        // The current backend sends the doctor list in `docters`.
        setDoctors(Array.isArray(data.docters) ? data.docters : []);
      } catch (loadError) {
        if (loadError.name !== "AbortError") {
          setError(loadError.message || "Could not connect to the server.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadDoctors();
    return () => controller.abort();
  }, []);

  const filteredDoctors = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    if (!query) return doctors;

    return doctors.filter((doctor) =>
      `${doctor.name || ""} ${doctor.email || ""}`.toLowerCase().includes(query),
    );
  }, [doctors, searchText]);

  return (
    <main className="doctors-page">
      <section className="doctors-intro">
        <p className="doctors-kicker"><span /> CARENEST DOCTOR DIRECTORY</p>
        <h1>Find care that feels <span>right for you.</span></h1>
        <p className="doctors-intro-copy">
          Explore the doctor profiles currently available on CareNest.
        </p>

        <label className="doctors-search">
          <span aria-hidden="true">⌕</span>
          <input
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search doctors by name or email"
            aria-label="Search doctors by name or email"
          />
        </label>

        <div className="doctors-results-line">
          <h2>CareNest doctors</h2>
          {!loading && !error && (
            <span>{filteredDoctors.length} {filteredDoctors.length === 1 ? "profile" : "profiles"}</span>
          )}
        </div>
      </section>

      {loading && (
        <div className="doctors-state" role="status">
          <span className="doctors-spinner" aria-hidden="true" />
          <p>Finding doctor profiles…</p>
        </div>
      )}

      {!loading && error && (
        <div className="doctors-state doctors-state-error" role="alert">
          <span className="doctors-state-icon" aria-hidden="true">!</span>
          <h2>We couldn’t load the doctor list</h2>
          <p>{error}</p>
          <p className="doctors-state-hint">Check that the backend server is running, then refresh this page.</p>
        </div>
      )}

      {!loading && !error && filteredDoctors.length === 0 && (
        <div className="doctors-state">
          <span className="doctors-state-icon" aria-hidden="true">♡</span>
          <h2>{doctors.length ? "No matching doctors" : "No doctor profiles yet"}</h2>
          <p>{doctors.length ? "Try a different name or email." : "Doctor accounts will appear here when they are registered."}</p>
          {searchText && (
            <button className="doctors-clear-button" type="button" onClick={() => setSearchText("")}>
              Clear search
            </button>
          )}
        </div>
      )}

      {!loading && !error && filteredDoctors.length > 0 && (
        <section className="doctors-grid" aria-label="Doctor profiles">
          {filteredDoctors.map((doctor) => (
            <article className="doctor-card" key={doctor._id || doctor.id || doctor.email}>
              <div className="doctor-card-topline">
                <span className="doctor-available"><span /> CareNest profile</span>
                <span className="doctor-card-plus" aria-hidden="true">+</span>
              </div>
              <img
                className="doctor-avatar"
                src={avatarImages[doctor.avatar] || avatarImages.avatar1}
                alt={`${doctor.name || "Doctor"} avatar`}
              />
              <h2>{doctor.name || "Doctor"}</h2>
              <p className="doctor-specialty">{doctor.specialty || "Healthcare professional"}</p>
              {doctor.email && <p className="doctor-email">{doctor.email}</p>}
              {doctor.clinicName && <p className="doctor-clinic">{doctor.clinicName}</p>}
              {doctor.experienceYears > 0 && (
                <span className="doctor-experience">
                  {doctor.experienceYears} years of experience
                </span>
              )}
              <Link
  className="doctor-profile-link"
  to={`/doctors/${encodeURIComponent(doctor._id)}`}
>
  View profile →
</Link>
              <div className="doctor-card-divider" />
              <p className="doctor-card-note">
                {doctor.bio || "Choose a time that works for you and plan your next step in care."}
              </p>
              <Link className="doctor-book-button" to={`/book-appointment?doctor=${encodeURIComponent(doctor._id || doctor.id || "")}`}>Book appointment <span aria-hidden="true">→</span></Link>
            </article>
          ))}
        </section>
      )}

      <section className="doctors-bottom-note">
        <div>
          <span className="doctors-bottom-icon" aria-hidden="true">✚</span>
          <p><strong>Still building your care team?</strong><br />Create an account to get ready for upcoming appointment features.</p>
        </div>
        <Link to="/register">Create an account <span aria-hidden="true">→</span></Link>
      </section>
    </main>
  );
}

export default FindDoctorsPage;
