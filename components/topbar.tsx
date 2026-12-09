import Link from "next/link";

export function Topbar({ current = "" }: { current?: string }) {
  return (
    <header className="topbar">
      <Link className="brand" href="/" aria-label="Crystal People home"><span className="brand-mark">c</span><span>crystal<span className="brand-muted">people</span></span></Link>
      <nav className="topbar-nav" aria-label="Main navigation">
        <Link className={current === "manager" ? "nav-link active" : "nav-link"} href="/manager">Manager</Link>
        <Link className={current === "employee" ? "nav-link active" : "nav-link"} href="/">Employee view</Link>
      </nav>
      <div className="profile-chip"><span className="profile-avatar">CP</span><span className="profile-name">Crystal Group</span></div>
    </header>
  );
}
