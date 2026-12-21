import { FiExternalLink } from "react-icons/fi";

const ago = (iso) => {
  if (!iso) return "";
  const days = (Date.now() - new Date(iso).getTime()) / 864e5;
  if (days < 1) return Math.max(1, Math.round(days * 24)) + "h ago";
  if (days < 30) return Math.round(days) + "d ago";
  return new Date(iso).toLocaleDateString("en-IN", { dateStyle: "medium" });
};

export default function NewsList({ items, name }) {
  return items.map((n) => (
    <a key={n.url} href={n.url} target="_blank" rel="noreferrer noopener">
      {n.title}
      <div className="muted small row" style={{ gap: 8, marginTop: 3, flexWrap: "wrap" }}>
        <span>{n.source}{n.published ? " · " + ago(n.published) : ""}</span>
        {n.relevance === "direct" && <span className="nbadge direct">About {name}</span>}
        {n.relevance === "context" && <span className="nbadge">Market context</span>}
        <FiExternalLink size={12} />
      </div>
    </a>
  ));
}
