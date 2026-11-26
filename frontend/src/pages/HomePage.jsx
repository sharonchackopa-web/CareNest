import { Link } from "react-router-dom";
import { useEffect , useState  } from "react";
import { useNavigate } from "react-router-dom";
import "./HomePage.css";
import { API_BASE_URL } from "../api";

const specialties = [
  { icon: "♡", name: "Cardiology", description: "Heart and circulation care" },
  { icon: "☼", name: "Dermatology", description: "Skin, hair, and nail care" },
  { icon: "✚", name: "General Medicine", description: "Everyday health concerns" },
  { icon: "☻", name: "Pediatrics", description: "Care for children and families" },
  { icon: "◉", name: "Orthopedics", description: "Bone, joint, and muscle care" },
  { icon: "◌", name: "Neurology", description: "Brain and nervous system care" },
];

const avatarImages = {
  avatar1: "/avatars/avatar1.svg",
  avatar2: "/avatars/avatar2.svg",
  avatar3: "/avatars/avatar3.svg",
  avatar4: "/avatars/avatar4.svg",
};

const steps = [
  {
    number: "01",
    title: "Find a doctor",
    description:
      "Explore doctor profiles and look for someone who fits your care needs.",
  },
  {
    number: "02",
    title: "Choose a time",
    description:
      "Look for an appointment time that works with your schedule.",
  },
  {
    number: "03",
    title: "Book your visit",
    description:
      "Review your choice and get ready for your appointment.",
  },
];

const features = [
  {
    icon: "⌕",
    title: "Explore doctor profiles",
    description:
      "Learn about specialties, qualifications, and experience as you compare care options.",
  },
  {
    icon: "◷",
    title: "Plan your visit",
    description:
      "Keep the appointment process clear, organized, and easy to follow.",
  },
  {
    icon: "♡",
    title: "A patient-first experience",
    description:
      "Use a welcoming place to begin managing your healthcare journey.",
  },
];

const faqs = [
  {
    question: "How do I find a doctor?",
    answer:
      "You’ll be able to explore doctors by specialty when the doctor search page is added to the app.",
  },
  {
    question: "Can I book an appointment online?",
    answer:
      "Online appointment booking is planned for CareNest and will be added in a later development step.",
  },
  {
    question: "Can doctors manage their profiles?",
    answer:
      "Doctor profiles, availability, and appointment management are planned features.",
  },
  {
    question: "Is my medical information private?",
    answer:
      "The app is being built with backend access controls for private information. Avoid entering real medical data while developing or testing.",
  },
];

function HomePage() {

const [doctors, setDoctors] = useState([]);
const [doctorsLoading, setDoctorsLoading] = useState(true);
const [doctorsError, setDoctorsError] = useState("");

useEffect(() => {
  async function  loaddocters() {
    try {
      const response = await fetch(`${API_BASE_URL}/api/docters`);
      const data = await response.json();
         if (!response.ok) {
        throw new Error(data.message || "Could not load doctors");
      }
      setDoctors(data.docters || []);
    } catch (error) {
      setDoctorsError(error.message)
    }finally{
      setDoctorsLoading(false)
    }
  }
  loaddocters();
}, []);



const HandleAppointment = () => {
  const Navigate = useNavigate();
  const user = localStorage.getItem("user")
  if(!user) {
    Navigate("/login");
  }
  Navigate("/book-appointment");
}


  return (
    <main className="home-page">
      <section className="home-hero">
        <div className="home-hero-content">
          <span className="home-eyebrow">
            <span className="home-eyebrow-dot" />
            Healthcare made more personal
          </span>

          <h1>
            Find the right doctor
            <span> for your healthcare</span>
          </h1>

          <p className="home-hero-description">
            Discover care that fits your needs. Explore doctors and take the
            next step toward your wellbeing.
          </p>

          <div className="home-hero-actions">
            <Link to="/doctors" className="home-button home-button-primary">
              Find Doctors <span aria-hidden="true">→</span>
            </Link>

            <Link to="/book-appointment" onClick={HandleAppointment} className="home-button home-button-secondary">
              Book Appointment
            </Link>
          </div>

          <p className="home-hero-note">
            A simpler way to take the next step in your care.
          </p>
        </div>

        <div
          className="home-hero-visual"
          aria-label="CareNest appointment preview"
        >
          <div className="home-orbit home-orbit-one" />
          <div className="home-orbit home-orbit-two" />

          <div className="home-health-icon" aria-hidden="true">
            <span>+</span>
          </div>

          <div className="home-appointment-card">
            <div className="home-appointment-card-top">
              <span className="home-mini-icon" aria-hidden="true">
                ✚
              </span>
              <span className="home-card-status">Care starts here</span>
            </div>

            <h2>Your health, in caring hands</h2>
            <p>Find a doctor and plan your next visit.</p>

            <div className="home-card-divider" />

            <div className="home-card-footer">
              <span className="home-card-avatar" aria-hidden="true">
                ♥
              </span>
              <span>Personal care, made simple</span>
            </div>
          </div>

          <div className="home-floating-badge">
            <span className="home-badge-check" aria-hidden="true">
              ✓
            </span>
            One step at a time
          </div>
        </div>
      </section>

      <section className="home-specialties-section">
        <div className="home-section-heading">
          <span className="home-section-kicker">CARE AREAS</span>
          <h2>Explore common specialties</h2>
          <p>
            Learn about different areas of care as you plan your next step.
          </p>
        </div>

        <div className="home-specialties-grid">
          {specialties.map((specialty) => (
            <article className="home-specialty-card" key={specialty.name}>
              <span className="home-specialty-icon" aria-hidden="true">
                {specialty.icon}
              </span>
              <h3>{specialty.name}</h3>
              <p>{specialty.description}</p>
            </article>
          ))}
        </div>
      </section>
        <section className="home-doctors-section" aria-labelledby="home-doctors-title">
          <div className="home-doctors-container">
            <div className="home-doctors-heading">
              <div>
                <span className="home-section-kicker">CARE YOU CAN EXPLORE</span>
                <h2 id="home-doctors-title">Meet our care team</h2>
                <p>Get to know the healthcare professionals on CareNest.</p>
              </div>
              <Link to="/doctors" className="home-doctors-view-all">
                View all doctors <span aria-hidden="true">→</span>
              </Link>
            </div>

            {doctorsLoading && (
              <div className="home-doctors-grid" aria-label="Loading doctor profiles" aria-busy="true">
                {[1, 2, 3].map((item) => (
                  <div className="home-doctor-card home-doctor-skeleton" key={item}>
                    <span className="home-doctor-skeleton-avatar" />
                    <span className="home-doctor-skeleton-line" />
                    <span className="home-doctor-skeleton-line short" />
                  </div>
                ))}
              </div>
            )}

            {!doctorsLoading && doctorsError && (
              <div className="home-doctors-message" role="status">
                <span className="home-doctors-message-icon" aria-hidden="true">!</span>
                <div><strong>Doctor profiles aren’t available right now.</strong><p>{doctorsError}</p></div>
              </div>
            )}

            {!doctorsLoading && !doctorsError && doctors.length === 0 && (
              <div className="home-doctors-empty">
                <span className="home-doctors-empty-icon" aria-hidden="true">✚</span>
                <div><strong>New profiles are on the way</strong><p>Check back soon to meet the doctors joining CareNest.</p></div>
              </div>
            )}

            {!doctorsLoading && !doctorsError && doctors.length > 0 && (
              <div className="home-doctors-grid">
                {doctors.slice(0, 3).map((doctor) => (
                  <article className="home-doctor-card" key={doctor.id || doctor._id}>
                    <div className="home-doctor-card-top">
                      <div className="home-doctor-avatar-wrap">
                        <img
                          src={avatarImages[doctor.avatar] || avatarImages.avatar1}
                          alt={`${doctor.name || "Doctor"} profile`}
                          className="home-doctor-avatar"
                        />
                      </div>
                      <span className="home-doctor-type">CareNest profile</span>
                    </div>
                    <div className="home-doctor-details">
                      <span className="home-doctor-label">HEALTHCARE PROFESSIONAL</span>
                      <h3>{doctor.name || "CareNest doctor"}</h3>
                      <p>Explore this doctor’s profile and learn more about available care.</p>
                    </div>
                    <Link to={`/doctors/${encodeURIComponent(doctor._id)}`} className="home-doctor-link">
                      Explore profile <span aria-hidden="true">→</span>
                    </Link>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

      <section className="home-steps-section">
        <div className="home-section-heading">
          <span className="home-section-kicker">HOW IT WORKS</span>
          <h2>Care in three simple steps</h2>
          <p>Start with what you need. Then choose the next step.</p>
        </div>

        <div className="home-steps-grid">
          {steps.map((step) => (
            <article className="home-step-card" key={step.number}>
              <span className="home-step-number">{step.number}</span>
              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="home-features-section">
        <div className="home-section-heading">
          <span className="home-section-kicker">A BETTER CARE JOURNEY</span>
          <h2>Designed around your wellbeing</h2>
          <p>
            CareNest brings useful information together in one welcoming place.
          </p>
        </div>

        <div className="home-features-grid">
          {features.map((feature) => (
            <article className="home-feature-card" key={feature.title}>
              <span className="home-feature-icon" aria-hidden="true">
                {feature.icon}
              </span>
              <h3>{feature.title}</h3>
              <p>{feature.description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="home-audience-section">
        <div className="home-section-heading">
          <span className="home-section-kicker">WHO CARENEST IS FOR</span>
          <h2>One place, two care journeys</h2>
        </div>

        <div className="home-audience-grid">
          <article className="home-audience-card">
            <span className="home-audience-label">FOR PATIENTS</span>
            <h3>Take charge of your care journey</h3>
            <p>
              Create a profile and get ready to explore care options as more
              appointment features are added.
            </p>
            <Link to="/register" className="home-text-link">
              Create an account <span aria-hidden="true">→</span>
            </Link>
          </article>

          <article className="home-audience-card home-audience-doctor">
            <span className="home-audience-label">FOR DOCTORS</span>
            <h3>Build your professional presence</h3>
            <p>
              Doctor profiles, availability, and appointment management are
              planned features for healthcare professionals.
            </p>
            <Link to="/register" className="home-text-link">
              Explore registration <span aria-hidden="true">→</span>
            </Link>
          </article>
        </div>
      </section>

      <section className="home-faq-section">
        <div className="home-section-heading">
          <span className="home-section-kicker">GOOD TO KNOW</span>
          <h2>Frequently asked questions</h2>
          <p>Helpful answers about the CareNest platform.</p>
        </div>

        <div className="home-faq-list">
          {faqs.map((faq) => (
            <details className="home-faq-item" key={faq.question}>
              <summary>{faq.question}</summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="home-bottom-cta">
        <div>
          <span className="home-section-kicker">YOUR NEXT STEP</span>
          <h2>Ready to begin your care journey?</h2>
          <p>Explore your options and start planning your care.</p>
        </div>

        <Link to="/doctors" className="home-button home-button-light">
          Explore Doctors <span aria-hidden="true">→</span>
        </Link>
      </section>

      <footer className="home-footer">
        <Link to="/" className="home-footer-brand">
          CareNest<span>+</span>
        </Link>
        <p>Care that feels closer.</p>
      </footer>
    </main>
  );
}

export default HomePage;
