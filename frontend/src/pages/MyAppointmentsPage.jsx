import { Link, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import "./MyAppointmentsPage.css";
import { API_BASE_URL } from "../api";

const appointmentStatusLabels = {
  Upcoming: "Waiting for doctor confirmation",
  Confirmed: "Booking complete",
  Completed: "Visit completed",
  Cancelled: "Cancelled",
};



function readUser() {
  try {
    return JSON.parse(localStorage.getItem("user")) || null;
  } catch {
    return null;
  }
}

function MyAppointmentsPage() {
  const user = readUser();
  const location = useLocation();
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(() => Boolean(user && user.role === "patient"));
  const [error, setError] = useState("");

async function handleCancel(appointmentId) {
  if(!window.confirm("Cancel this appointment")) return;

  try {
    const response = await fetch(`${API_BASE_URL}/api/appointments/${appointmentId}` ,{
      method:"DELETE",
      headers:{
        Authorization:`Bearer ${localStorage.getItem("token")}`,
      }
    })
    const data = await response.json();
    if(!response.ok) {
      throw new Error("Could not cancel appointment.")
    }
     setAppointments((current) => current.map((appointment) =>
      appointment._id === appointmentId ? { ...appointment, status: data.appointment.status } : appointment
    ));
  } catch (error) {
      setError(error.message || "Could not connect to the server.");
  }
}

  useEffect(() => {
    if (!user || user.role !== "patient") {
      return undefined;
    }

    const controller = new AbortController();
    let firstLoad = true;
    let requestInProgress = false;
    async function loadAppointments() {
      if (requestInProgress) return;
      requestInProgress = true;
      if (firstLoad) setLoading(true);
      setError("");
      try {
        const response = await fetch(`${API_BASE_URL}/api/appointments/mine`, {
          signal: controller.signal,
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Could not load your appointments.");
        setAppointments(Array.isArray(data.appointments) ? data.appointments : []);
      } catch (loadError) {
        if (loadError.name !== "AbortError") setError(loadError.message || "Could not connect to the server.");
      } finally {
        requestInProgress = false;
        if (firstLoad && !controller.signal.aborted) {
          setLoading(false);
          firstLoad = false;
        }
      }
    }
    loadAppointments();
    const refreshTimer = window.setInterval(loadAppointments, 5000);
    return () => {
      window.clearInterval(refreshTimer);
      controller.abort();
    };
  }, [user, location.key]);

  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const upcomingAppointments = appointments.filter(
    (appointment) => appointment.date >= todayKey && !["Cancelled", "Completed"].includes(appointment.status),
  );
  const pastAppointments = appointments.filter(
    (appointment) => appointment.status === "Completed" || appointment.date < todayKey,
  );
  const recentlyBookedAppointment = appointments.find(
    (appointment) => appointment._id === location.state?.appointmentId,
  );

  if (!user) {
    return (
      <main className="appointments-page">
        <section className="appointments-access-card">
          <span className="appointments-icon" aria-hidden="true">▦</span>
          <p className="appointments-kicker">YOUR CARE, ORGANIZED</p>
          <h1>Log in to view appointments</h1>
          <p>Sign in to access your personal appointment area.</p>
          <Link className="appointments-primary-button" to="/login">Go to login <span aria-hidden="true">→</span></Link>
        </section>
      </main>
    );
  }

  if (user.role !== "patient") {
    return (
      <main className="appointments-page">
        <section className="appointments-access-card">
          <span className="appointments-icon" aria-hidden="true">♡</span>
          <p className="appointments-kicker">PATIENT APPOINTMENTS</p>
          <h1>This page is for patients</h1>
          <p>Sign in with a patient account to see personal appointments.</p>
          <Link className="appointments-secondary-link" to="/">Return home</Link>
        </section>
      </main>
    );
  }

  return (
    <main className="appointments-page">
      <section className="appointments-header">
        <div>
          <p className="appointments-kicker"><span /> YOUR CARE, ORGANIZED</p>
          <h1>My appointments</h1>
          <p>Keep track of your visits and plan your next step in care.</p>
        </div>
        <Link className="appointments-primary-button" to="/doctors">Find a doctor <span aria-hidden="true">→</span></Link>
      </section>

      <section className="appointments-summary" aria-label="Appointment summary">
        <article><span className="summary-icon">▦</span><div><strong>Upcoming</strong><span>{upcomingAppointments.length} {upcomingAppointments.length === 1 ? "appointment" : "appointments"}</span></div></article>
        <article><span className="summary-icon summary-icon-blue">◷</span><div><strong>Past visits</strong><span>{pastAppointments.length} {pastAppointments.length === 1 ? "appointment" : "appointments"}</span></div></article>
        <article><span className="summary-icon summary-icon-gold">♡</span><div><strong>Care journey</strong><span>Ready for your next step</span></div></article>
      </section>

      <section className="saved-appointments" aria-label="Your booked appointments">
        {location.state?.booked && <p className="appointment-booked-banner" role="status"><span>✓</span> {recentlyBookedAppointment?.status === "Confirmed" ? "The doctor confirmed your appointment. Booking complete." : "Booking request sent. We’ll update this page when the doctor confirms it."}</p>}
        <div className="saved-appointments-heading"><div><p className="appointments-kicker">YOUR APPOINTMENTS</p><h2>Booked appointments</h2></div><Link className="appointments-secondary-link" to="/book-appointment">Book another →</Link></div>
        {loading ? <p role="status">Loading your appointments…</p> : error ? <p className="appointments-load-error" role="alert">{error}</p> : appointments.length === 0 ? <div className="appointments-empty"><div className="appointments-empty-art" aria-hidden="true">♡</div><h2>No appointments yet</h2><p className="appointments-empty-copy">When you book a visit, it will appear here.</p><Link className="appointments-primary-button" to="/doctors">Find a doctor <span aria-hidden="true">→</span></Link></div> : (
        <div className="saved-appointments-list">{appointments.slice().sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)).map((appointment) => <article className="saved-appointment-card" key={appointment._id}>
          <div className="saved-appointment-date"><strong>{new Date(`${appointment.date}T12:00:00`).toLocaleDateString("en", { day: "2-digit" })}</strong><span>{new Date(`${appointment.date}T12:00:00`).toLocaleDateString("en", { month: "short" })}</span></div>
          <div className="saved-appointment-main"><h3>{appointment.doctorName}</h3><p>{new Date(`${appointment.date}T12:00:00`).toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" })} · {new Date(`2000-01-01T${appointment.time}`).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" })}</p><span>{appointment.visitType}{appointment.reason ? ` · ${appointment.reason}` : ""}</span></div>
          
          {/* <span className={`saved-appointment-status ${(appointment.status || "Upcoming").toLowerCase()}`}>
           
            {appointmentStatusLabels[appointment.status] || appointment.status || appointmentStatusLabels.Upcoming}
          </span> */}
          <div className="saved-appointment-actions">
          {["Upcoming", "Confirmed"].includes(appointment.status) && (
    <button
      className="cancel-appointment-button"
      type="button"
      onClick={() => handleCancel(appointment._id)}
      aria-label={`Cancel appointment with ${appointment.doctorName}`}
    >
      Cancel
    </button>
  )}

  <span className={`saved-appointment-status ${(appointment.status || "Upcoming").toLowerCase()}`}>
    {appointmentStatusLabels[appointment.status] ||
      appointment.status ||
      appointmentStatusLabels.Upcoming}
  </span>
</div>
         
         
        </article>)}
        </div>
        )}
      </section>
    </main>
  );
}

export default MyAppointmentsPage;
