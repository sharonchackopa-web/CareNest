import { Link } from "react-router-dom";
import "./CareNestFooter.css";

function CareNestFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="carenest-footer">
      <div className="carenest-footer-inner">
        <section className="carenest-footer-cta">
          <div>
            <span className="carenest-footer-eyebrow">YOUR NEXT STEP IN CARE</span>
            <h2>Good care starts with a conversation.</h2>
            <p>Find a doctor who understands what matters to you.</p>
          </div>

          <Link className="carenest-footer-cta-button" to="/doctors">
            Find a doctor <span aria-hidden="true">→</span>
          </Link>

          <span className="carenest-footer-decoration" aria-hidden="true">+</span>
        </section>

        <div className="carenest-footer-columns">
          <div className="carenest-footer-brand">
            <Link className="carenest-footer-logo" to="/">
              CareNest<span>+</span>
            </Link>
            <p>
              A simpler way to find care, plan appointments, and take your next
              step toward feeling better.
            </p>
          </div>

          <nav className="carenest-footer-links" aria-label="CareNest links">
            <div>
              <h3>Explore</h3>
              <Link to="/">Home</Link>
              <Link to="/doctors">Find doctors</Link>
              <Link to="/book-appointment">Book appointment</Link>
            </div>

            <div>
              <h3>Your account</h3>
              <Link to="/my-appointments">My appointments</Link>
              <Link to="/login">Log in</Link>
              <Link to="/register">Create an account</Link>
            </div>
          </nav>

          <div className="carenest-footer-note">
            <span className="carenest-footer-note-icon" aria-hidden="true">✚</span>
            <p>
              <strong>Here for your wellbeing.</strong>
              <br />
              CareNest helps you connect with healthcare professionals.
            </p>
          </div>
        </div>

        <div className="carenest-footer-bottom">
          <span>© {year} CareNest. All rights reserved.</span>
          <span>Thoughtful care, one step at a time.</span>
        </div>
      </div>
    </footer>
  );
}

export default CareNestFooter;