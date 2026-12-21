import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { FiActivity, FiClock, FiGrid, FiLogOut, FiUser } from "react-icons/fi";
import { useAuth } from "../auth";
import { Logo } from "../ui";

const NAV = [["/app", "Dashboard", FiGrid, true], ["/app/analyze", "Analyze", FiActivity], ["/app/history", "History", FiClock], ["/app/profile", "Profile", FiUser]];
const TITLES = { "/app": "Dashboard", "/app/analyze": "Analyze a trading idea", "/app/history": "History", "/app/profile": "Profile and settings" };

export default function Shell() {
  const { user, logout } = useAuth();
  const loc = useLocation();
  const nav = useNavigate();
  const initial = (user.name || "?").trim()[0].toUpperCase();
  return (
    <div className="shell">
      <aside className="side">
        <div className="logo"><Logo to="/app" /></div>
        <nav className="stack" style={{ gap: 6 }}>
          {NAV.map(([to, label, Icon, end]) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => "navitem" + (isActive ? " active" : "")}><Icon size={19} />{label}</NavLink>
          ))}
        </nav>
        <div className="sidefoot" style={{ marginTop: "auto" }}>
          <button className="navitem" style={{ width: "100%", background: "none", border: 0, cursor: "pointer", font: "inherit" }} onClick={() => { logout(); nav("/"); }}><FiLogOut size={19} />Log out</button>
        </div>
      </aside>
      <main className="main">
        <div className="topbar">
          <h2 style={{ fontSize: "1.5rem" }}>{TITLES[loc.pathname] || "VerityQuant"}</h2>
          <Link to="/app/profile" className="avatar" aria-label="Your profile">{initial}</Link>
        </div>
        <Outlet />
        <div className="appfoot">
          <div className="links">{[["terms", "Terms"], ["privacy", "Privacy"], ["cookies", "Cookies"], ["disclaimer", "Risk disclaimer"]].map(([k, l]) => <Link key={k} to={"/legal/" + k}>{l}</Link>)}</div>
          <p>Educational tool, not investment advice. Investments in securities markets are subject to market risks. Prices may be delayed.</p>
        </div>
      </main>
    </div>
  );
}
