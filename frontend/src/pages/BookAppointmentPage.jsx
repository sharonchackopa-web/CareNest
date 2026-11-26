import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { API_BASE_URL } from "../api";
import "./BookAppointmentPage.css";

const avatars = { avatar1: "/avatars/avatar1.svg", avatar2: "/avatars/avatar2.svg", avatar3: "/avatars/avatar3.svg", avatar4: "/avatars/avatar4.svg" };
const pad = (value) => String(value).padStart(2, "0");
const dateKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

function readUser() {
  try { return JSON.parse(localStorage.getItem("user")) || null; } catch { return null; }
}

function BookAppointmentPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const user = readUser();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [doctorId, setDoctorId] = useState(searchParams.get("doctor") || "");
  const [visitType, setVisitType] = useState("In person");
  const [date, setDate] = useState(() => dateKey(new Date(Date.now() + 86400000)));
  const [time, setTime] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function loadDoctors() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/docters`, { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Could not load doctors.");
        const list = Array.isArray(data.docters) ? data.docters : [];
        setDoctors(list);
        if (!list.some((doctor) => (doctor._id || doctor.id) === (searchParams.get("doctor") || ""))) setDoctorId(list[0]?._id || list[0]?.id || "");
      } catch (loadError) {
        if (loadError.name !== "AbortError") setError(loadError.message || "Could not connect to the server.");
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }
    loadDoctors();
    return () => controller.abort();
  }, [searchParams]);

  const selectedDoctor = useMemo(() => doctors.find((doctor) => (doctor._id || doctor.id) === doctorId), [doctors, doctorId]);
  const minimumDate = dateKey(new Date());
  const displayDate = date ? new Date(`${date}T12:00:00`).toLocaleDateString("en", { weekday: "short", month: "short", day: "numeric" }) : "Choose a date";
  const selectedWeekday = date
    ? new Date(`${date}T12:00:00`).toLocaleDateString("en-US", { weekday: "long" })
    : "";
  const slots = useMemo(() => {
    if (!selectedDoctor) return [];
    const availability = selectedDoctor.availability || {
      isAcceptingAppointments: true,
      days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      startTime: "09:00",
      endTime: "16:00",
      slotDurationMinutes: 30,
    };
    if (availability.isAcceptingAppointments === false) return [];

    const availableDays = Array.isArray(availability.days)
      ? availability.days
      : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    if (!availableDays.includes(selectedWeekday)) return [];

    const [startHour, startMinute] = (availability.startTime || "09:00").split(":").map(Number);
    const [endHour, endMinute] = (availability.endTime || "16:00").split(":").map(Number);
    const start = startHour * 60 + startMinute;
    const end = endHour * 60 + endMinute;
    const duration = Number(availability.slotDurationMinutes) || 30;
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return [];

    const generatedSlots = [];
    for (let minute = start; minute + duration <= end; minute += duration) {
      generatedSlots.push(`${pad(Math.floor(minute / 60))}:${pad(minute % 60)}`);
    }
    return generatedSlots;
  }, [selectedDoctor, selectedWeekday]);

  function isPastSlot(slot) {
    if (date !== minimumDate) return false;
    const [hours, minutes] = slot.split(":").map(Number);
    const now = new Date();
    return hours * 60 + minutes <= now.getHours() * 60 + now.getMinutes();
  }

  async function bookAppointment(event) {
    event.preventDefault();
    if (!user) {  toast.error("Please login first");navigate("/login", { state: { from: "/book-appointment" } }); return; }
    if (user.role !== "patient") { toast.error("Please sign in with a patient account to book."); return; }
    if (!selectedDoctor || !date || !time) { toast.error("Choose a doctor, date, and time to continue."); return; }
    setSaving(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/appointments`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify({
          doctorId: selectedDoctor._id || selectedDoctor.id,
          date,
          time,
          visitType,
          reason: reason.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not book this appointment.");
      toast.success("Booking request sent. Waiting for doctor confirmation.");
      navigate("/my-appointment", { state: { booked: true, appointmentId: data.appointment?._id } });
      localStorage.setItem( "Appoinment" , JSON.stringify(data))
    } catch (bookingError) {
      toast.error(bookingError.message || "We couldn’t save your appointment. Please try again.");
    } finally { setSaving(false); }
  }

  return (
    <main className="booking-page">
      <div className="booking-breadcrumb"><Link to="/">Home</Link><span>›</span><Link to="/doctors">Find doctors</Link><span>›</span><span>Book appointment</span></div>
      <header className="booking-header">
        <div><p className="booking-kicker"><span /> YOUR CARE, ON YOUR TIME</p><h1>Book an appointment</h1><p>Choose a doctor and a time that works for you. We’ll take care of the rest.</p></div>
        <div className="booking-steps" aria-label="Booking steps"><span className="booking-step active"><b>1</b> Choose a time</span><i /><span className="booking-step"><b>2</b> Confirm</span></div>
      </header>

      <div className="booking-layout">
        <form className="booking-form" onSubmit={bookAppointment}>
          <section className="booking-section">
            <div className="booking-section-heading"><span className="booking-number">01</span><div><h2>Choose your doctor</h2><p>Pick the care professional you’d like to see.</p></div></div>
            {loading ? <div className="booking-message" role="status">Loading available doctors…</div> : error ? <div className="booking-message booking-error" role="alert"><strong>We couldn’t load the doctors.</strong><span>{error}</span><Link to="/doctors">Browse doctor directory →</Link></div> : doctors.length === 0 ? <div className="booking-message">No doctor profiles are available yet. <Link to="/doctors">Visit the doctor directory →</Link></div> : (
              <div className="booking-doctor-grid">{doctors.map((doctor) => {
                const id = doctor._id || doctor.id;
                return <button className={`booking-doctor-option ${doctorId === id ? "selected" : ""}`} key={id || doctor.email} type="button" aria-pressed={doctorId === id} onClick={() => { setDoctorId(id); setTime(""); }}>
                  <img src={avatars[doctor.avatar] || avatars.avatar1} alt="" /><span className="booking-doctor-copy"><strong>{doctor.name || "Doctor"}</strong><small>{doctor.specialty || "Healthcare professional"}</small></span><span className="booking-radio" aria-hidden="true">{doctorId === id ? "✓" : ""}</span>
                </button>;
              })}</div>
            )}
          </section>

          <section className="booking-section">
            <div className="booking-section-heading"><span className="booking-number">02</span><div><h2>How would you like to meet?</h2><p>Select a visit type that feels right for you.</p></div></div>
            <div className="booking-visit-options" role="group" aria-label="Visit type">
              {[{ name: "In person", icon: "⌖", detail: "At the doctor’s clinic" }, { name: "Video visit", icon: "▣", detail: "Meet from wherever you are" }].map((option) => <button key={option.name} className={`booking-visit-option ${visitType === option.name ? "selected" : ""}`} type="button" aria-pressed={visitType === option.name} onClick={() => setVisitType(option.name)}><span className="booking-visit-icon">{option.icon}</span><span><strong>{option.name}</strong><small>{option.detail}</small></span><span className="booking-radio" aria-hidden="true">{visitType === option.name ? "✓" : ""}</span></button>)}
            </div>
          </section>

          <section className="booking-section">
            <div className="booking-section-heading"><span className="booking-number">03</span><div><h2>Pick a date &amp; time</h2><p>Appointments are shown in your local time.</p></div></div>
            <label className="booking-label" htmlFor="booking-date">Appointment date</label>
            <div className="booking-date-wrap"><span aria-hidden="true">▦</span><input id="booking-date" type="date" value={date} min={minimumDate} onChange={(event) => { setDate(event.target.value); setTime(""); }} required /></div>
            <div className="booking-time-heading"><strong>Available times</strong><span>{displayDate}</span></div>
            {slots.length > 0 ? (
              <div className="booking-time-grid" role="group" aria-label="Available appointment times">
                {slots.map((slot) => (
                  <button key={slot} type="button" disabled={isPastSlot(slot)} className={`booking-time-option ${time === slot ? "selected" : ""}`} aria-pressed={time === slot} onClick={() => setTime(slot)}>
                    {new Date(`2000-01-01T${slot}`).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" })}
                  </button>
                ))}
              </div>
            ) : (
              <p className="booking-no-times" role="status">
                {selectedDoctor?.availability?.isAcceptingAppointments === false
                  ? "This doctor is not accepting appointments right now."
                  : selectedDoctor
                    ? `No appointments are available on ${selectedWeekday}. Choose another date.`
                    : "Choose a doctor to see available times."}
              </p>
            )}
          </section>

          <section className="booking-section booking-section-last">
            <div className="booking-section-heading"><span className="booking-number">04</span><div><h2>Anything we should know?</h2><p>Share a short note to help prepare for your visit.</p></div></div>
            <label className="booking-label" htmlFor="booking-reason">Reason for visit <span>Optional</span></label>
            <textarea id="booking-reason" value={reason} onChange={(event) => setReason(event.target.value)} maxLength={300} placeholder="For example: annual check-up, follow-up visit…" rows={3} />
          </section>
        </form>

        <aside className="booking-summary">
          <div className="booking-summary-top"><span className="booking-summary-icon">▦</span><div><p>YOUR VISIT</p><h2>Appointment summary</h2></div></div>
          {selectedDoctor ? <div className="booking-summary-doctor"><img src={avatars[selectedDoctor.avatar] || avatars.avatar1} alt="" /><div><strong>{selectedDoctor.name || "Doctor"}</strong><span>Healthcare professional</span></div></div> : <div className="booking-summary-placeholder">{loading ? "Finding available doctors…" : "Choose a doctor to get started"}</div>}
          <div className="booking-summary-divider" />
          <div className="booking-summary-row"><span>Visit type</span><strong>{visitType}</strong></div>
          <div className="booking-summary-row"><span>Date</span><strong>{date ? new Date(`${date}T12:00:00`).toLocaleDateString("en", { month: "long", day: "numeric", year: "numeric" }) : "Choose a date"}</strong></div>
          <div className="booking-summary-row"><span>Time</span><strong>{time ? new Date(`2000-01-01T${time}`).toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" }) : "Choose a time"}</strong></div>
          <button className="booking-submit" type="button" onClick={bookAppointment} disabled={saving || loading || doctors.length === 0 || !time} aria-live="polite" aria-busy={saving}>{saving ? "Booking your visit…" : "Confirm appointment"}<span aria-hidden="true">→</span></button>
          <p className="booking-summary-foot"><span>♧</span> Your appointment is saved to your CareNest account.</p>
          {!user && <p className="booking-login-hint">You’ll be asked to log in before confirming.</p>}
        </aside>
      </div>
    </main>
  );
}

export default BookAppointmentPage;
