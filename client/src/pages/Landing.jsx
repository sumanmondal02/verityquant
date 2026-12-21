import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { FiActivity, FiBarChart2, FiBookOpen, FiClock, FiCpu, FiShield } from "react-icons/fi";
import { Logo, Page } from "../ui";
import { useAuth } from "../auth";

function HeroVisual() {
  const draw = (delay, dur = 1.4) => ({ initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { delay, duration: dur, ease: "easeInOut" } });
  return (
    <div className="card" style={{ padding: 18, position: "relative" }} aria-label="Illustration: a strategy that looks great on old data but weak on new data">
      <svg viewBox="0 0 560 330" width="100%" role="img">
        <rect x="330" y="10" width="220" height="290" rx="10" fill="rgba(157,140,255,.08)" />
        <text x="344" y="32" fill="#9d8cff" fontSize="12" fontWeight="700">Unseen data</text>
        <text x="22" y="32" fill="#8794a1" fontSize="12" fontWeight="700">Data used to pick settings</text>
        {[80, 150, 220].map((y) => <line key={y} x1="10" x2="550" y1={y} y2={y} stroke="rgba(255,255,255,.05)" />)}
        <motion.path d="M20 285 C 120 265, 210 235, 330 200 S 470 120, 545 85" fill="none" stroke="#8794a1" strokeWidth="2" strokeLinecap="round" {...draw(0.2)} />
        <motion.path d="M20 285 C 90 240, 170 170, 330 110" fill="none" stroke="#1fd18a" strokeWidth="3.5" strokeLinecap="round" {...draw(0.4)} />
        <motion.path d="M330 110 C 380 118, 420 170, 470 190 S 520 205, 545 208" fill="none" stroke="#f2b84b" strokeWidth="3.5" strokeLinecap="round" {...draw(1.8, 1.2)} />
      </svg>
      <motion.div className="verdict MODIFY" style={{ marginTop: 6 }} initial={{ opacity: 0, scale: 0.9, y: 8 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ delay: 3, type: "spring", stiffness: 260, damping: 18 }}>
        <span className="badge MODIFY" style={{ background: "rgba(242,184,75,.22)" }}>MODIFY</span>
        <div><strong>Strong on old data. Weak on new data.</strong><div className="muted small">Sample result. Fine-tuned ideas often fade like this.</div></div>
      </motion.div>
    </div>
  );
}

const FEATURES = [
  [FiShield, "Tested on data it has never seen", "We hold back the newest part of the price history and check whether your idea still works there."],
  [FiBarChart2, "Real costs included", "Brokerage, taxes and slippage reduce profits. We subtract them so results are not flattering."],
  [FiCpu, "Explained in plain words", "No jargon walls. Every result comes with what it means for you and what to try next."],
  [FiActivity, "Three ideas to test", "Trend following, dip buying and breakouts, on NSE and BSE stocks and indices."],
  [FiClock, "A journal of your tests", "See how your habits change over time and get a nudge when you are over-tweaking."],
  [FiBookOpen, "Learn as you go", "Tap the i beside any setting to see what it does and what happens if you raise or lower it."],
];
const FAQ = [
  ["Does VerityQuant tell me what to buy?", "No. It tests whether a trading idea held up on past data and explains the result. It is educational and not investment advice."],
  ["Is real money used?", "Never. Every test is a simulation on historical prices."],
  ["Why does a good-looking backtest fail in real life?", "Settings are often tuned until the past looks great, which is called overfitting. The idea then fails on new data. We check for exactly that."],
  ["Which markets does it cover?", "NSE and BSE shares and major indices, using daily prices. Prices may be delayed."],
];

export function SiteFooter() {
  const nav = useNavigate();
  return (
    <footer className="sitefoot">
      <div className="wrap stack">
        <div className="footgrid">
          <div><Logo /><p className="muted small" style={{ marginTop: 12, maxWidth: 320 }}>Check a trading idea on data it has never seen, before you risk real money.</p></div>
          <div><h4>Product</h4><Link to="/register">Create account</Link><Link to="/login">Log in</Link></div>
          <div><h4>Legal</h4>{[["terms", "Terms of Use"], ["privacy", "Privacy Policy"], ["cookies", "Cookies"], ["disclaimer", "Risk disclaimer"]].map(([k, l]) => <button key={k} onClick={() => nav("/legal/" + k)}>{l}</button>)}</div>
          <div><h4>Contact</h4><p className="muted small">[support email here]</p></div>
        </div>
        <p className="muted small">Educational tool, not investment advice. Investments in securities markets are subject to market risks. Past performance does not guarantee future results.</p>
      </div>
    </footer>
  );
}

export default function Landing() {
  const { user } = useAuth();
  return (
    <Page>
      <header className="lbar">
        <div className="wrap">
          <Logo />
          <nav><a href="#how">How it works</a><a href="#features">Features</a><a href="#faq">FAQ</a></nav>
          <div className="row">
            {user ? <Link className="btn primary sm" to="/app">Open dashboard</Link> : (<>
              <Link className="btn ghost sm" to="/login">Log in</Link>
              <Link className="btn primary sm" to="/register">Sign up</Link></>)}
          </div>
        </div>
      </header>

      <div className="wrap hero">
        <div>
          <h1>A great backtest means nothing until it survives data it has never seen.</h1>
          <p className="lead">Test a trading idea on NSE and BSE prices in minutes. We tell you in plain words whether to trust it, before real money is on the line.</p>
          <div className="hero-cta">
            <Link className="btn primary" to={user ? "/app/analyze" : "/register"}>Test my first idea</Link>
            <a className="btn ghost" href="#how">See how it works</a>
          </div>
          <p className="muted small" style={{ marginTop: 18 }}>Free to use. No real trades. Educational only.</p>
        </div>
        <HeroVisual />
      </div>

      <section className="section" id="how">
        <div className="wrap">
          <h2>How a test works</h2>
          <p className="sub">Each step happens automatically. You choose the idea and the settings.</p>
          <div className="how">
            <div className="card"><h3>Pick a stock and an idea</h3><p className="muted" style={{ marginTop: 8 }}>Choose a company or index, then one of three simple ideas, such as buying when a trend turns up.</p></div>
            <div className="card"><h3>We replay it on the past</h3><p className="muted" style={{ marginTop: 8 }}>Day by day, with costs, on the older part of the history. Then on newer data the idea has never seen.</p></div>
            <div className="card"><h3>You get a clear verdict</h3><p className="muted" style={{ marginTop: 8 }}>Deploy, Modify or Reject, with reasons in plain words, a chart of your money, and ideas to try next.</p></div>
          </div>
        </div>
      </section>

      <section className="section" id="features">
        <div className="wrap">
          <h2>Built for people who are not statisticians</h2>
          <div className="feat">
            {FEATURES.map(([Icon, t, d]) => (
              <motion.div className="card" key={t} whileHover={{ y: -3 }} transition={{ duration: 0.18 }}>
                <div className="ico"><Icon /></div><h3>{t}</h3><p className="muted" style={{ marginTop: 6 }}>{d}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="section faq" id="faq">
        <div className="wrap" style={{ maxWidth: 780 }}>
          <h2>Questions</h2>
          <div style={{ marginTop: 20 }}>{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
        </div>
      </section>

      <section className="section">
        <div className="wrap"><div className="cta stack" style={{ justifyItems: "center" }}>
          <h2>Find out if your idea is real or just lucky</h2>
          <Link className="btn primary" to={user ? "/app/analyze" : "/register"}>Create a free account</Link>
        </div></div>
      </section>
      <SiteFooter />
    </Page>
  );
}
