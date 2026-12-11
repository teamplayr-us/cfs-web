import { CONTACT_EMAIL } from "@/data/links";

export default function Footer() {
  return (
    <footer>
      <div className="wrap foot-inner">
        <a className="logo" href="/">
          College Flag <span style={{ color: "var(--red)" }}>Showcase</span>{" "}
          Series
        </a>
        <div>
          Questions?{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
        </div>
        <div>
          © 2026 College Flag Showcase Series ·{" "}
          <a href="/terms">Terms &amp; Privacy</a>
        </div>
      </div>
    </footer>
  );
}
