import { useEffect, useState } from "react";
import "./DoctorDashboard.css";
import { Link } from "react-router-dom";
import { API_BASE_URL } from "../api";

const weekDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const defaultAvailability = {
  isAcceptingAppointments: true,
  days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
  startTime: "09:00",
  endTime: "16:00",
  slotDurationMinutes: 30,
};

function formatAvailabilityTime(time) {
  if (!time) return "Not set";
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(2000, 0, 1, hours, minutes).toLocaleTimeString("en", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function normalizeAvailability(value = {}) {
  return {
    ...defaultAvailability,
    ...value,
    days: Array.isArray(value.days) ? value.days : defaultAvailability.days,
  };
}

function DoctorDashboard() {
  const [doctor] = useState(() => {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
});
  const doctorId = doctor?.id || doctor?._id;
  const [appointments, setAppointments] = useState([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [appointmentError, setAppointmentError] = useState("");
  const [availability, setAvailability] = useState(defaultAvailability);
  const [availabilityDraft, setAvailabilityDraft] = useState(defaultAvailability);
  const [availabilityLoading, setAvailabilityLoading] = useState(true);
  const [availabilitySaving, setAvailabilitySaving] = useState(false);
  const [availabilityEditing, setAvailabilityEditing] = useState(false);
  const [availabilityMessage, setAvailabilityMessage] = useState("");
  const [availabilityError, setAvailabilityError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function loadAppointments() {
      setAppointmentsLoading(true);
      setAppointmentError("");
      try {
        const response = await fetch(`${API_BASE_URL}/api/appointments/mine`, {
          signal: controller.signal,
          headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Could not load your appointments.");
        setAppointments(Array.isArray(data.appointments) ? data.appointments : []);
      } catch (loadError) {
        if (loadError.name !== "AbortError") setAppointmentError(loadError.message || "Could not load your appointments.");
      } finally {
        if (!controller.signal.aborted) setAppointmentsLoading(false);
      }
    }
    loadAppointments();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAvailability() {
      try {
        if (!doctorId) throw new Error("Sign in again to load your schedule.");
        const response = await fetch(
          `${API_BASE_URL}/api/docters/${encodeURIComponent(doctorId)}`,
          { signal: controller.signal },
        );
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Could not load your availability.");
        const saved = normalizeAvailability(data.doctor?.availability);
        setAvailability(saved);
        setAvailabilityDraft(saved);
      } catch (loadError) {
        if (loadError.name !== "AbortError") {
          setAvailabilityError(loadError.message || "Could not load your availability.");
        }
      } finally {
        if (!controller.signal.aborted) setAvailabilityLoading(false);
      }
    }

    loadAvailability();
    return () => controller.abort();
  }, [doctorId, doctor?.id, doctor?._id]);

  function toggleAvailableDay(day) {
    setAvailabilityDraft((current) => ({
      ...current,
      days: current.days.includes(day)
        ? current.days.filter((item) => item !== day)
        : [...current.days, day],
    }));
  }

  async function saveAvailability(event) {
    event.preventDefault();
    setAvailabilitySaving(true);
    setAvailabilityError("");
    setAvailabilityMessage("");

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/api/docters/availability`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(availabilityDraft),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not save your availability.");

      const saved = normalizeAvailability(data.availability);
      setAvailability(saved);
      setAvailabilityDraft(saved);
      setAvailabilityEditing(false);
      setAvailabilityMessage(data.message || "Availability saved.");
    } catch (saveError) {
      setAvailabilityError(saveError.message || "Could not save your availability.");
    } finally {
      setAvailabilitySaving(false);
    }
  }

  function cancelAvailabilityEdit() {
    setAvailabilityDraft(availability);
    setAvailabilityEditing(false);
    setAvailabilityError("");
    setAvailabilityMessage("");
  }

  const updateStatus = async (id, status) => {
    setAppointmentError("");
    try {
      const response = await fetch(`${API_BASE_URL}/api/appointments/${encodeURIComponent(id)}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not update appointment status.");
      setAppointments((current) => current.map((appointment) =>
        appointment._id === id ? data.appointment : appointment,
      ));
    } catch (updateError) {
      setAppointmentError(updateError.message || "Could not update appointment status.");
    }
  };

  const pendingCount = appointments.filter(
    (appointment) => appointment.status === "Upcoming"
  ).length;

  return (
    <main className="doctor-dashboard">
      <aside className="doctor-sidebar">
        <a className="doctor-brand" href="/">
          CareNest<span>+</span>
        </a>

        <p className="doctor-sidebar-label">WORKSPACE</p>
        <nav className="doctor-nav" aria-label="Doctor dashboard">
          <a className="active" href="#overview">▦ <span>Overview</span></a>
          <a href="#appointments">▣ <span>Appointments</span></a>
          <a href="#availability">◷ <span>Availability</span></a>
          <a href="#profile">○ <span>My profile</span></a>
        </nav>

        <div className="doctor-sidebar-help">
          <span>✦</span>
          <strong>Care starts here</strong>
          <p>Manage your schedule and help patients get the care they need.</p>
        </div>
      </aside>

      <section className="doctor-main" id="overview">
        <header className="doctor-topbar">
          <div>
            <p className="doctor-eyebrow">DOCTOR WORKSPACE</p>
            <h1>Good morning, Doctor</h1>
          </div>
          <div className="doctor-user">
            <div className="doctor-avatar">DR</div>
            <div>
              <strong>{doctor?.name || "Doctor"}</strong>
              <span>{doctor?.email || "Healthcare professional"}</span>
            </div>
          </div>
        </header>

        <section className="doctor-welcome">
          <div>
            <span className="doctor-welcome-label">YOUR DAY AT A GLANCE</span>
            <h2>Take care of today, one patient at a time.</h2>
            <p>Here’s your appointment schedule for today.</p>
          </div>
          <div className="doctor-welcome-icon" aria-hidden="true">✚</div>
        </section>

        <section className="doctor-stats" aria-label="Appointment summary">
          <article className="doctor-stat-card">
            <span className="doctor-stat-icon teal">▣</span>
            <div><p>Booked appointments</p><strong>{appointments.length}</strong></div>
            <small>For your doctor profile</small>
          </article>
          <article className="doctor-stat-card">
            <span className="doctor-stat-icon amber">◷</span>
            <div><p>Need confirmation</p><strong>{pendingCount}</strong></div>
            <small>Review pending requests</small>
          </article>
          <article className="doctor-stat-card">
            <span className="doctor-stat-icon blue">✓</span>
            <div><p>Completed visits</p><strong>4</strong></div>
            <small>This week</small>
          </article>
        </section>

        <section className="doctor-content-grid">
          <article className="doctor-panel" id="appointments">
            <div className="doctor-panel-heading">
              <div>
                <p className="doctor-eyebrow">YOUR SCHEDULE</p>
                <h2>Patient appointments</h2>
              </div>
              <span className="doctor-date">All booked dates</span>
            </div>

            {appointmentError && <p className="doctor-availability-feedback error" role="alert">{appointmentError}</p>}
            <div className="doctor-appointment-list">
              {appointmentsLoading ? (
                <p className="doctor-availability-copy" role="status">Loading your appointments…</p>
              ) : appointments.length === 0 ? (
                <p className="doctor-availability-copy">No patient appointments have been booked for your profile yet.</p>
              ) : appointments.map((appointment) => (
                <article className="doctor-appointment" key={appointment._id}>
                  <div className="doctor-time">
                    {appointment.time ? new Date(`2000-01-01T${appointment.time}`).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" }) : "Time pending"}
                    {appointment.date && <small>{new Date(`${appointment.date}T12:00:00`).toLocaleDateString("en", { month: "short", day: "numeric" })}</small>}
                  </div>
                  <div className="doctor-appointment-marker" aria-hidden="true" />
                  <div className="doctor-patient">
                    <strong>{appointment.patientName || appointment.patient || "Patient"}</strong>
                    <span>{appointment.visitType || appointment.type || "Consultation"}</span>
                  </div>
                  <span className={`doctor-status ${(appointment.status || "Upcoming").toLowerCase()}`}>
                    {appointment.status || "Upcoming"}
                  </span>
                  <div className="doctor-actions">
                    {appointment.status === "Pending" ? (
                      <button
                        type="button"
                        onClick={() => updateStatus(appointment._id, "Confirmed")}
                      >
                        Confirm
                      </button>
                    ) : appointment.status !== "Completed" ? (
                      <button
                        type="button"
                        className="doctor-complete-button"
                        onClick={() => updateStatus(appointment._id, "Completed")}
                      >
                        Mark complete
                      </button>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </article>

          <aside className="doctor-side-panels">


            <article className="doctor-panel" id="profile">
  <div className="doctor-panel-heading">
    <div>
      <p className="doctor-eyebrow">YOUR INFORMATION</p>
      <h2>Doctor profile</h2>
    </div>
  </div>

  <div className="doctor-user doctor-profile-summary">
    <div className="doctor-avatar">DR</div>
    <div>
       <strong>{doctor?.name || "Doctor"}</strong>
              <span>{doctor?.email || "Healthcare professional"}</span>
    </div>
  </div>

 <Link to={`/doctors/${encodeURIComponent(doctor?.id)}`}>  <button className="doctor-outline-button" type="button">
    View profile
  </button>
  </Link>
</article>

            <article className="doctor-panel" id="availability">
              <div className="doctor-panel-heading">
                <div>
                  <p className="doctor-eyebrow">SCHEDULE</p>
                  <h2>Availability</h2>
                </div>
                <span className={`doctor-availability-dot ${availability.isAcceptingAppointments ? "open" : "closed"}`} />
              </div>
              {availabilityLoading ? (
                <p className="doctor-availability-copy">Loading your weekly schedule…</p>
              ) : (
                <>
                  <p className="doctor-availability-copy">
                    {availability.isAcceptingAppointments
                      ? "Patients can book during your selected hours."
                      : "You are not currently accepting appointments."}
                  </p>
                  {availability.isAcceptingAppointments && (
                    <>
                      <div className="doctor-availability-days">
                        {weekDays.map((day) => (
                          <span className={availability.days.includes(day) ? "selected" : ""} key={day} title={day}>
                            {day.slice(0, 2)}
                          </span>
                        ))}
                      </div>
                      <div className="doctor-hours">
                        <span>Available hours</span>
                        <strong>{formatAvailabilityTime(availability.startTime)} – {formatAvailabilityTime(availability.endTime)}</strong>
                      </div>
                      <p className="doctor-slot-note">Appointments every {availability.slotDurationMinutes} minutes</p>
                    </>
                  )}
                  {!availabilityEditing ? (
                    <button
                      className="doctor-outline-button"
                      type="button"
                      onClick={() => {
                        setAvailabilityDraft(availability);
                        setAvailabilityEditing(true);
                        setAvailabilityMessage("");
                        setAvailabilityError("");
                      }}
                    >
                      Manage availability
                    </button>
                  ) : (
                    <form className="doctor-availability-form" onSubmit={saveAvailability}>
                      <label className="doctor-accepting-toggle">
                        <input
                          type="checkbox"
                          checked={availabilityDraft.isAcceptingAppointments}
                          onChange={(event) => setAvailabilityDraft((current) => ({
                            ...current,
                            isAcceptingAppointments: event.target.checked,
                          }))}
                        />
                        <span>Accept new appointments</span>
                      </label>

                      <fieldset disabled={!availabilityDraft.isAcceptingAppointments}>
                        <legend>Days available</legend>
                        <div className="doctor-day-options">
                          {weekDays.map((day) => (
                            <button
                              key={day}
                              className={availabilityDraft.days.includes(day) ? "selected" : ""}
                              type="button"
                              aria-pressed={availabilityDraft.days.includes(day)}
                              onClick={() => toggleAvailableDay(day)}
                            >
                              {day.slice(0, 3)}
                            </button>
                          ))}
                        </div>
                      </fieldset>

                      <div className="doctor-time-fields">
                        <label>Start time<input type="time" value={availabilityDraft.startTime} onChange={(event) => setAvailabilityDraft((current) => ({ ...current, startTime: event.target.value }))} required /></label>
                        <label>End time<input type="time" value={availabilityDraft.endTime} onChange={(event) => setAvailabilityDraft((current) => ({ ...current, endTime: event.target.value }))} required /></label>
                      </div>

                      <label className="doctor-duration-field">
                        Appointment length
                        <select value={availabilityDraft.slotDurationMinutes} onChange={(event) => setAvailabilityDraft((current) => ({ ...current, slotDurationMinutes: Number(event.target.value) }))}>
                          <option value={15}>15 minutes</option>
                          <option value={30}>30 minutes</option>
                          <option value={45}>45 minutes</option>
                          <option value={60}>60 minutes</option>
                        </select>
                      </label>

                      {availabilityError && <p className="doctor-availability-feedback error" role="alert">{availabilityError}</p>}
                      <div className="doctor-availability-actions">
                        <button className="doctor-availability-save" type="submit" disabled={availabilitySaving}>
                          {availabilitySaving ? "Saving…" : "Save schedule"}
                        </button>
                        <button className="doctor-availability-cancel" type="button" onClick={cancelAvailabilityEdit} disabled={availabilitySaving}>
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                  {availabilityMessage && <p className="doctor-availability-feedback success" role="status">{availabilityMessage}</p>}
                  {!availabilityEditing && availabilityError && <p className="doctor-availability-feedback error" role="alert">{availabilityError}</p>}
                </>
              )}
            </article>

            <article className="doctor-tip-card">
              <span>✦</span>
              <h2>Quick reminder</h2>
              <p>Review pending appointment requests so patients can plan their visit.</p>
            </article>
          </aside>
        </section>
      </section>
    </main>
  );
}

export default DoctorDashboard;
