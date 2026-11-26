import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import "./DoctorDetailsPage.css";
import { API_BASE_URL } from "../api";

function DoctorDetailsPage() {
  const { id } = useParams();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadDoctor() {
      try {
        const response = await fetch(
          `${API_BASE_URL}/api/docters/${encodeURIComponent(id)}`
        );
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Could not load this doctor.");
        }

        setDoctor(data.doctor);
      } catch (loadError) {
        setError(loadError.message || "Could not connect to the server.");
      } finally {
        setLoading(false);
      }
    }

    loadDoctor();
  }, [id]);

  if (loading) return <main><p>Loading doctor profile…</p></main>;

  if (error || !doctor) {
    return (
      <main>
        <h1>Doctor profile unavailable</h1>
        <p>{error || "Doctor not found."}</p>
        <Link to="/doctors">Back to Find Doctors</Link>
      </main>
    );
  }

  return (
  <main className="doctor-details-page">
    <Link className="doctor-details-back" to="/doctors">
      <span aria-hidden="true">←</span> Back to Find Doctors
    </Link>

    <article className="doctor-details-card">
      <div className="doctor-details-topline">
        <span className="doctor-details-badge">CareNest doctor</span>
        <span className="doctor-details-plus" aria-hidden="true">✚</span>
      </div>

      <div className="doctor-details-avatar" aria-hidden="true">
        {doctor.name?.charAt(0)?.toUpperCase() || "D"}
      </div>

      <p className="doctor-details-specialty">
        {doctor.specialty || "Healthcare professional"}
      </p>
      <h1>{doctor.name}</h1>
      {doctor.email && <p className="doctor-details-email">{doctor.email}</p>}

      <div className="doctor-details-facts">
        <div>
          <span>Experience</span>
          <strong>{doctor.experienceYears || 0} years</strong>
        </div>
        <div>
          <span>Clinic</span>
          <strong>{doctor.clinicName || "Not provided"}</strong>
        </div>
        <div>
          <span>Consultation fee</span>
          <strong>
            {doctor.consultationFee
              ? `$${doctor.consultationFee}`
              : "Not provided"}
          </strong>
        </div>
      </div>

      <p className="doctor-details-bio">
        {doctor.bio || "This doctor has not added a profile description yet."}
      </p>

      <Link
        className="doctor-details-book"
        to={`/book-appointment?doctor=${encodeURIComponent(doctor._id)}`}
      >
        Book appointment <span aria-hidden="true">→</span>
      </Link>
    </article>
  </main>
);
}

export default DoctorDetailsPage;
