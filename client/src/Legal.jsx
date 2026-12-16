const PAGES = {
  terms: {
    title: "Terms of Use",
    items: [
      ["Educational tool", "VerityQuant tests trading ideas on historical price data and explains the results. It is not investment advice and does not recommend buying or selling any security."],
      ["Your responsibility", "Any decision to trade is yours. Trading in derivatives and shares carries a risk of loss, including loss of all capital."],
      ["Your account", "Keep your password private. You may stop using the service and delete your account at any time from your profile."],
      ["Acceptable use", "Do not attempt to disrupt the service, scrape it at scale, or access other users' data."],
      ["Changes and law", "We may change these terms and will update the date below. These terms are governed by the laws of India [add city/jurisdiction]."],
    ],
  },
  privacy: {
    title: "Privacy Policy",
    items: [
      ["What we collect", "Your name, email, a hashed password (never the password itself), the profile choices you make (experience, goal, comfort with losses), and the analyses you run."],
      ["Why", "To run your account, show your history, and tailor tips and warnings. We do not sell your data and do not use advertising trackers."],
      ["Your rights", "You can edit your profile, download your data, and delete your account with all analyses from the Profile page."],
      ["Consent", "We record the date and version of the terms you accepted at sign-up. You can withdraw consent by deleting your account."],
      ["Security and retention", "Passwords are hashed and data is stored with a managed database provider. We keep data until you delete it. [Add retention and breach-contact details.]"],
      ["Contact", "[Add grievance officer name and email here.] This policy is written with India's Digital Personal Data Protection Act, 2023 in mind."],
    ],
  },
  cookies: {
    title: "Cookies and local storage",
    items: [
      ["What we store in your browser", "A login token so you stay signed in, and your last-used test settings so the form remembers them."],
      ["What we do not use", "No advertising or cross-site tracking cookies."],
      ["Control", "Logging out or clearing your browser data removes these items."],
    ],
  },
  disclaimer: {
    title: "Risk disclaimer",
    items: [
      ["Not advice", "Results are educational. VerityQuant is not a SEBI-registered investment adviser or research analyst [confirm your status with a lawyer]."],
      ["Past performance", "Backtests use historical data and cannot predict the future. A DEPLOY verdict means a strategy passed our checks on past data, not that it will make money."],
      ["Data and simulation", "Prices come from a third-party source and may be delayed or contain errors. Simulated results simplify real trading, so real results can be worse."],
      ["Risk", "Derivatives (F&O) trading can cause losses larger than expected. Only risk money you can afford to lose."],
    ],
  },
};

export default function Legal({ page, onBack }) {
  const p = PAGES[page];
  return (
    <div className="legal card">
      <button className="btn ghost" onClick={onBack}>Back</button>
      <h2>{p.title}</h2>
      <p className="muted">Draft: replace the [bracketed] items and have it reviewed before launch. Last updated: December 2026.</p>
      {p.items.map(([h, t]) => (
        <div key={h}><h3>{h}</h3><p>{t}</p></div>
      ))}
    </div>
  );
}