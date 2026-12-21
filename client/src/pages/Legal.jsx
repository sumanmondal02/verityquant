import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../auth";
import { FiArrowLeft } from "react-icons/fi";
import { Logo, Page } from "../ui";
import { SiteFooter } from "./Landing";

const PAGES = {
  terms: { title: "Terms of Use", items: [
    ["Educational tool", "VerityQuant tests trading ideas on historical price data and explains the results. It is not investment advice and does not recommend buying or selling any security."],
    ["Your responsibility", "Any decision to trade is yours. Trading in shares and derivatives carries a risk of loss, including loss of all capital."],
    ["Your account", "You must be 18 or older. Keep your password private. You can delete your account at any time from your profile."],
    ["Acceptable use", "Do not attempt to disrupt the service, scrape it at scale, or access other people's data."],
    ["Changes and law", "We may change these terms and will update the date below. These terms are governed by the laws of India [add city and jurisdiction]."] ] },
  privacy: { title: "Privacy Policy", items: [
    ["What we collect", "Your name, email, date of birth, a hashed password (never the password itself), the profile answers you choose to give, and the tests you run."],
    ["Why we collect it", "To run your account, show your history, check you are 18 or older, and tailor explanations and warnings to you. We do not sell your data and do not use advertising trackers."],
    ["AI-written explanations", "To write plain-language explanations, we send your test settings, results and profile answers (not your name, email or date of birth) to Google (Gemini API). On Google's free tier, content sent may be used to improve its products [switch to a paid tier before launch]. News headlines are fetched from public sources."],
    ["Your rights", "You can edit your profile, download your data as an Excel file, and permanently delete your account and all tests from the Profile page."],
    ["Consent", "We record when you accepted these terms and which version. You can withdraw consent by deleting your account."],
    ["Security and retention", "Passwords are hashed. Data is stored with a managed database provider and kept until you delete it. [Add retention, backup and breach-notice details.]"],
    ["Contact", "[Add grievance officer name and email.] This policy is written with India's Digital Personal Data Protection Act, 2023 in mind."] ] },
  cookies: { title: "Cookies and local storage", items: [
    ["What we store in your browser", "A login token so you stay signed in, your last-used test settings, and your recently searched stocks."],
    ["What we do not use", "No advertising or cross-site tracking cookies."],
    ["Control", "Logging out or clearing your browser data removes these items."] ] },
  disclaimer: { title: "Risk disclaimer", items: [
    ["Not advice", "Results are educational. VerityQuant is not a SEBI-registered investment adviser or research analyst [confirm your status with a lawyer]."],
    ["Past performance", "Backtests use historical data and cannot predict the future. A DEPLOY verdict means an idea passed our checks on past data, not that it will make money."],
    ["Data and simulation", "Prices come from a third-party source and may be delayed or contain errors. Simulated results simplify real trading, so real results can be worse."],
    ["AI explanations", "AI-written text can be wrong. It only describes the test results and never predicts prices or tells you what to buy."],
    ["Risk", "Derivatives (F&O) trading can cause losses larger than expected. Only risk money you can afford to lose."] ] },
};

export default function Legal() {
  const { page } = useParams();
  const nav = useNavigate();
  const { state } = useLocation();
  const { user } = useAuth();
  const p = PAGES[page] || PAGES.terms;
  // Opened from the register page: go back there. Opened from any footer: landing page (or the app if logged in).
  const back = () => (state && state.from ? nav(-1) : nav(user ? "/app" : "/", { replace: true }));
  return (
    <Page>
      <header className="lbar"><div className="wrap"><Logo /><button className="back" onClick={back}><FiArrowLeft /> Back</button></div></header>
      <div className="wrap legal">
        <h2>{p.title}</h2>
        <p className="muted small" style={{ marginTop: 8 }}>Draft: replace the [bracketed] items and have it reviewed by a lawyer before launch. Last updated: December 2026.</p>
        {p.items.map(([h, t]) => <div key={h}><h3>{h}</h3><p>{t}</p></div>)}
      </div>
      <SiteFooter />
    </Page>
  );
}
