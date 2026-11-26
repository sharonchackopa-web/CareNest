import { useEffect, useState } from "react";
import { Link, NavLink , useNavigate } from "react-router-dom";
import "./Navbar.css";

const avatarImages = {
  avatar1: "/avatars/avatar1.svg",
  avatar2: "/avatars/avatar2.svg",
  avatar3: "/avatars/avatar3.svg",
  avatar4: "/avatars/avatar4.svg",
};







const readUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user")) || null;
  } catch {
    return null;
  }
};

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [user, setUser] = useState(readUser);

  const closeMenu = () => setMenuOpen(false);

  useEffect(() => {
    const refreshUser = () => setUser(readUser());
    window.addEventListener("auth-change", refreshUser);
    window.addEventListener("storage", refreshUser);
    return () => {
      window.removeEventListener("auth-change", refreshUser);
      window.removeEventListener("storage", refreshUser);
    };
  }, []);

  const navigate = useNavigate();

  const Handlelogout = () =>{
    
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.dispatchEvent(new Event("auth-change"));
    closeMenu();
    navigate("/login");
}

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-logo" onClick={closeMenu}>
          CareNest<span>+</span>
        </Link>

        <button
          type="button"
          className="navbar-toggle"
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? "✕" : "☰"}
        </button>

        <nav className={menuOpen ? "navbar-links open" : "navbar-links"}>
          <NavLink to="/" end onClick={closeMenu}>Home</NavLink>
          <NavLink to="/doctors" onClick={closeMenu}>Find Doctors</NavLink>
          {user ? (
            <div className="navbar-profile">
                {user.role === "patient" && (
                    <NavLink to="/my-appointment" onClick={closeMenu}>
                        My Appointments
                    </NavLink>
                )}
                {user.role === "doctor" && (
                    <NavLink to="/doctor-dashboard" onClick={closeMenu}>
                        Doctor Dashboard
                    </NavLink>
                )}
                {user.role === "admin" && (
                 
  <NavLink to="/admin-dashboard" onClick={closeMenu}>
    Admin Dashboard
  </NavLink>
)}       
              <Link to={user.role === "doctor" ? "/docterProfileEditPage" : "/profile"} onClick={closeMenu}  className="navbar-profile-link"><img
                src={avatarImages[user.avatar] || avatarImages.avatar1}
                alt=""
                className="navbar-avatar"
              />
              <span>{user.name}</span>
              </Link>
              
               <button  className="navbar-logout" type="button" onClick={Handlelogout}>LogOut</button>
            </div>
          ) : (
            <>
              <NavLink to="/login" onClick={closeMenu}>Login</NavLink>
              <Link to="/register" className="navbar-cta" onClick={closeMenu}>
                Register
              </Link>
          
            </>
          )}
             
        </nav>
      </div>
    </header>
  );
}

export default Navbar;
