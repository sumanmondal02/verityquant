import { useEffect, useState } from "react";
import { api, getToken, getSavedUser, saveSession, clearSession } from "./api";
import AuthForm from "./AuthForm";
import Analyze from "./Analyze";
import History from "./History";
import Profile from "./Profile";
import Legal from "./Legal";

const LEGAL = ["terms", "privacy", "cookies", "disclaimer"];

function Logo({ onClick }) {
  const [ok, setOk] = useState(true);
  return (
    <div className="logo" onClick={onClick}>
      {ok
        ? <img src="/logo.png" alt="VerityQuant logo" onError={() => setOk(false)} />
        : <span className="logo-mark">V</span>}
      <span className="logo-text">Verity<b>Quant</b></span>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(getSavedUser);
  const [page, setPage] = useState("analyze");

  useEffect(() => {
    const onLogout = () => { clearSession(); setUser(null); };
    window.addEventListener("vq-logout", onLogout);
    return () => window.removeEventListener("vq-logout", onLogout);
  }, []);

  useEffect(() => {
    if (!getToken()) return;
    api("/me").then((u) => { saveSession(getToken(), u); setUser(u); }).catch(() => {});
  }, []);

  const go = (p) => { setPage(p); window.scrollTo(0, 0); };
  const logout = () => { clearSession(); setUser(null); go("analyze"); };
  const isLegal = LEGAL.includes(page);

  return (
    <div className="app">
      <header className="topbar">
        <div className="wrap">
          <Logo onClick={() => go("analyze")} />
          {user && (
            <nav>
              {[["analyze", "Analyze"], ["history", "History"], ["profile", "Profile"]].map(([k, l]) => (
                <button key={k} className={"navlink" + (page === k ? " active" : "")} onClick={() => go(k)}>{l}</button>
              ))}
              <button className="navlink" onClick={logout}>Log out</button>
            </nav>
          )}
        </div>
      </header>

      <main className="wrap grow">
        {isLegal && <Legal page={page} onBack={() => go("analyze")} />}
        {!isLegal && !user && <AuthForm onAuth={(u) => { setUser(u); go("analyze"); }} onNavigate={go} />}
        {!isLegal && user && (
          <>
            {!user.goal && page !== "profile" && (
              <div className="nudge">
                Tell us your goal and comfort with losses to get tips that fit you.{" "}
                <a href="#" onClick={(e) => { e.preventDefault(); go("profile"); }}>Complete your profile</a>
              </div>
            )}
            <div hidden={page !== "analyze"}><Analyze user={user} /></div>
            {page === "history" && <History />}
            {page === "profile" && <Profile user={user} onSaved={setUser} onDeleted={logout} />}
          </>
        )}
      </main>

      <footer className="footer">
        <div className="wrap footer-grid">
          <div>
            <Logo onClick={() => go("analyze")} />
            <p className="muted">Check a trading idea on data it has never seen, before you risk real money.</p>
          </div>
          <div>
            <h4>Product</h4>
            <button className="linkbtn" onClick={() => go("analyze")}>Analyze</button>
            <button className="linkbtn" onClick={() => go("history")}>History</button>
          </div>
          <div>
            <h4>Legal</h4>
            {LEGAL.map((k) => (
              <button key={k} className="linkbtn" onClick={() => go(k)}>
                {{ terms: "Terms of Use", privacy: "Privacy Policy", cookies: "Cookies", disclaimer: "Risk disclaimer" }[k]}
              </button>
            ))}
          </div>
          <div>
            <h4>Contact</h4>
            <p className="muted">[support email here]</p>
          </div>
        </div>
        <div className="wrap">
          <p className="muted small">
            Educational tool, not investment advice. Investments in securities markets are subject to market risks. Past performance does not guarantee future results.
          </p>
        </div>
      </footer>
    </div>
  );
}