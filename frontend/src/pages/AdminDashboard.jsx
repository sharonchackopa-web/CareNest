import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import "./AdminDashboard.css";
import { API_BASE_URL } from "../api";

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("user")) || null;
  } catch {
    return null;
  }
}

function getInitials(name = "User") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function AdminDashboard() {
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [admins, setAdmins] = useState([]);
  const [counts, setCounts] = useState({
    doctors: 0,
    patients: 0,
    admins: 0,
  });
  const [searchText, setSearchText] = useState("");
  const [activeRole, setActiveRole] = useState("doctors");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const currentAdmin = getStoredUser();
  const searchQuery = searchText.trim().toLowerCase();

  const filteredDoctors = doctors.filter((doctor) =>
    `${doctor.name || ""} ${doctor.email || ""} ${doctor.specialty || ""}`
      .toLowerCase()
      .includes(searchQuery),
  );

  const filteredPatients = patients.filter((patient) =>
    `${patient.name || ""} ${patient.email || ""}`
      .toLowerCase()
      .includes(searchQuery),
  );

  const filteredAdmins = admins.filter((adminUser) =>
    `${adminUser.name || ""} ${adminUser.email || ""}`
      .toLowerCase()
      .includes(searchQuery),
  );

  const roleViews = {
    doctors: { label: "Doctors", noun: "doctor", users: filteredDoctors, total: counts.doctors, color: "doctor" },
    patients: { label: "Patients", noun: "patient", users: filteredPatients, total: counts.patients, color: "patient" },
    admins: { label: "Admins", noun: "admin", users: filteredAdmins, total: counts.admins, color: "admin" },
  };
  const currentView = roleViews[activeRole];

  async function handleBlockToggle(user) {
    const nextIsBlocked = !user.isBlocked;
    const action = nextIsBlocked ? "Block" : "unblock";

    if (!window.confirm(`Are you sure you want to ${action} ${user.name}?`)) {
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/api/admin/users/${user._id}/block`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ isBlocked: nextIsBlocked }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `Could not ${action} this user.`);
      }

      const updatedUser = data.user;

      if (updatedUser.role === "doctor") {
        setDoctors((current) =>
          current.map((doctor) =>
            doctor._id === updatedUser._id
              ? { ...doctor, ...updatedUser }
              : doctor,
          ),
        );
      } else if (updatedUser.role === "patient") {
        setPatients((current) =>
          current.map((patient) =>
            patient._id === updatedUser._id
              ? { ...patient, ...updatedUser }
              : patient,
          ),
        );
      } else if (updatedUser.role === "admin") {
        setAdmins((current) =>
          current.map((admin) => admin._id === updatedUser._id ? { ...admin, ...updatedUser } : admin),
        );
      }

      toast.success(data.message || `User ${action.toLowerCase()}ed.`);
    } catch (actionError) {
      toast.error(actionError.message || `Could not ${action} this user.`);
    }
  }

  async function handleRoleChange(user, newRole) {
    if (newRole === user.role) return;

    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `${API_BASE_URL}/api/admin/users/${user._id}/role`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ role: newRole }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not update the user's role.");
      }

      const updatedUser = data.user;
      const userId = String(updatedUser._id);

      setDoctors((current) =>
        current.filter((item) => String(item._id) !== userId),
      );
      setPatients((current) =>
        current.filter((item) => String(item._id) !== userId),
      );
      setAdmins((current) =>
        current.filter((item) => String(item._id) !== userId),
      );

      if (updatedUser.role === "doctor") {
        setDoctors((current) => [...current, updatedUser]);
      } else if (updatedUser.role === "patient") {
        setPatients((current) => [...current, updatedUser]);
      } else if (updatedUser.role === "admin") {
        setAdmins((current) => [...current, updatedUser]);
      }

      setCounts((current) => ({
        ...current,
        [user.role]: Math.max(0, current[user.role] - 1),
        [updatedUser.role]: current[updatedUser.role] + 1,
      }));

      toast.success(data.message || "User role updated.");
    } catch (roleError) {
      toast.error(roleError.message || "Could not update the user's role.");
    }
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadUsers() {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          throw new Error("Please log in with an admin account.");
        }

        const response = await fetch(`${API_BASE_URL}/api/admin/users`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
          signal: controller.signal,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Could not load users.");
        }

        setDoctors(Array.isArray(data.doctors) ? data.doctors : []);
        setPatients(Array.isArray(data.patients) ? data.patients : []);
        setAdmins(Array.isArray(data.admins) ? data.admins : []);
        setCounts({
          doctors: data.counts?.doctors ?? 0,
          patients: data.counts?.patients ?? 0,
          admins: data.counts?.admins ?? 0,
        });
      } catch (loadError) {
        if (loadError.name !== "AbortError") {
          setError(loadError.message || "Could not connect to the server.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadUsers();

    return () => controller.abort();
  }, []);

  function renderRoleSelector(user) {
    const currentAdminId = currentAdmin?.id || currentAdmin?._id;
    const isCurrentAdmin =
      currentAdminId && String(user._id) === String(currentAdminId);

    return (
      <label className="admin-role-control">
        <span className="admin-visually-hidden">
          Change role for {user.name || "user"}
        </span>
        <select
          value={user.role}
          onChange={(event) => handleRoleChange(user, event.target.value)}
          disabled={Boolean(isCurrentAdmin)}
        >
          <option value="patient">Patient</option>
          <option value="doctor">Doctor</option>
          <option value="admin">Admin</option>
        </select>
      </label>
    );
  }

  return (
    <main className="admin-dashboard admin-dashboard-directory">
      <section className="admin-main" id="overview">
        <header className="admin-topbar">
          <div>
            <Link className="admin-brand" to="/">CareNest<span>+</span></Link>
            <p className="admin-eyebrow admin-header-caption">ADMIN CONSOLE</p>
          </div>

          <div className="admin-user">
            <div className="admin-avatar">
              {getInitials(currentAdmin?.name || "Admin")}
            </div>
            <div>
              <strong>{currentAdmin?.name || "Administrator"}</strong>
              <span>Admin account</span>
            </div>
          </div>
        </header>

        <section className="admin-welcome admin-welcome-compact">
          <div>
            <span className="admin-welcome-label">ACCOUNT MANAGEMENT</span>
            <h1>Manage your community</h1>
            <p>Browse users, update roles, and control account access.</p>
          </div>
          <span className="admin-welcome-icon" aria-hidden="true">
            ✦
          </span>
        </section>

        {!loading && !error && (
          <section className="admin-stats admin-stat-strip" aria-label="Platform summary">
            <article className="admin-stat-card"><span className="admin-stat-icon teal">♙</span><div><p>Patients</p><strong>{counts.patients}</strong></div><small>registered accounts</small></article>
            <article className="admin-stat-card"><span className="admin-stat-icon blue">⚕</span><div><p>Doctors</p><strong>{counts.doctors}</strong></div><small>provider accounts</small></article>
            <article className="admin-stat-card"><span className="admin-stat-icon violet">◆</span><div><p>Admins</p><strong>{counts.admins}</strong></div><small>team accounts</small></article>
          </section>
        )}

        <section className="admin-directory-toolbar" aria-label="Account directory controls">
          <div>
            <p className="admin-eyebrow">DIRECTORY</p>
            <h2>Accounts</h2>
          </div>
          <div className="admin-user-search">
            <span className="admin-search-icon" aria-hidden="true">
              ⌕
            </span>
            <input
              id="admin-user-search"
              type="search"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder={`Search ${currentView.label.toLowerCase()} by name${activeRole === "doctors" ? ", email, or specialty" : " or email"}`}
            />
            {searchText && (
              <button type="button" onClick={() => setSearchText("")}>
                Clear
              </button>
            )}
          </div>
        </section>

        <nav className="admin-role-tabs" aria-label="Choose account type">
          {Object.entries(roleViews).map(([key, view]) => (
            <button key={key} type="button" className={activeRole === key ? `active ${view.color}` : ""} onClick={() => setActiveRole(key)} aria-pressed={activeRole === key}>
              <span>{view.label}</span><b>{view.total}</b>
            </button>
          ))}
        </nav>

        {error && (
          <div className="admin-data-message admin-data-error" role="alert">
            <strong>Could not load the account lists.</strong>
            <span>{error}</span>
            <span>
              Check that the backend is running and that you are signed in as an
              admin.
            </span>
          </div>
        )}

        {loading && (
          <div className="admin-data-message" role="status">
            Loading accounts…
          </div>
        )}

        {!loading && !error && (
          <section className="admin-panel admin-directory-panel" aria-live="polite">
            <div className="admin-panel-heading">
              <div><p className="admin-eyebrow">{currentView.label.toUpperCase()} DIRECTORY</p><h2>{currentView.label} <span className="admin-result-count">{currentView.users.length} shown</span></h2></div>
              <span className={`admin-directory-mark ${currentView.color}`} aria-hidden="true">{activeRole === "doctors" ? "⚕" : activeRole === "patients" ? "♙" : "◆"}</span>
            </div>
            {currentView.users.length === 0 ? (
              <div className="admin-empty-state"><span>⌕</span><strong>{searchQuery ? `No ${currentView.noun}s match this search` : `No ${currentView.noun} accounts yet`}</strong><p>{searchQuery ? "Try another name, email, or specialty." : "Accounts will appear here when they are added."}</p></div>
            ) : (
              <div className="admin-table-wrap"><table className="admin-account-table">
                <thead><tr><th>Account</th><th>Contact</th>{activeRole === "doctors" && <th>Specialty</th>}<th>Status</th><th>Role</th><th className="admin-actions-heading">Access</th></tr></thead>
                <tbody>{currentView.users.map((user) => {
                  const isAdmin = activeRole === "admins";
                  return <tr key={user._id}>
                    <td><div className="admin-table-account"><span className={`admin-data-avatar ${currentView.color}`}>{getInitials(user.name)}</span><span><strong>{user.name || `Unnamed ${currentView.noun}`}</strong><small>CareNest {currentView.noun}</small></span></div></td>
                    <td className="admin-table-email">{user.email || "No email provided"}</td>
                    {activeRole === "doctors" && <td>{user.specialty || "Not added"}</td>}
                    <td><span className={`admin-account-status ${isAdmin ? "admin-status" : user.isBlocked ? "blocked" : "active"}`}>{isAdmin ? "Administrator" : user.isBlocked ? "Blocked" : "Active"}</span></td>
                    <td>{renderRoleSelector(user)}</td>
                    <td>{!isAdmin && <button type="button" className={`admin-block-button ${user.isBlocked ? "unblock" : "block"}`} onClick={() => handleBlockToggle(user)}>{user.isBlocked ? "Unblock" : "Block"}</button>}</td>
                  </tr>;
                })}</tbody>
              </table></div>
            )}
          </section>
        )}
      </section>
    </main>
  );
}

export default AdminDashboard;
