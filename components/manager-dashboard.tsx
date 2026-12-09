"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowIcon, ChartIcon, CheckIcon, SparkleIcon } from "@/components/icons";
import { Topbar } from "@/components/topbar";
import { demoEmployees } from "@/lib/people";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { Employee, Review } from "@/lib/types";

type CoachResult = { flags: string[]; rewrittenComment: string; tips: string[] };
export function ManagerDashboard() {
  const [employees, setEmployees] = useState<Employee[]>(demoEmployees);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [activeEmployee, setActiveEmployee] = useState<Employee | null>(null);
  const [scores, setScores] = useState([3, 3, 3]);
  const [comment, setComment] = useState("");
  const [coach, setCoach] = useState<CoachResult | null>(null);
  const [coachError, setCoachError] = useState("");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [saveError, setSaveError] = useState("");
  const [currentMonth, setCurrentMonth] = useState("");
  const currentMonthLabel = currentMonth
    ? new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(new Date(`${currentMonth}T00:00:00`))
    : "";

  const loadData = useCallback(async () => {
    if (!supabase) { setLoading(false); return; }
    setLoading(true);
    const [employeeResult, reviewResult] = await Promise.all([
      supabase.from("employees").select("id,name,email,role").eq("role", "employee").order("name"),
      supabase.from("reviews").select("id,employee_id,review_month,output_quality,attendance,teamwork,comment,created_at"),
    ]);
    if (employeeResult.error || reviewResult.error) {
      setLoadError(employeeResult.error?.message ?? reviewResult.error?.message ?? "Could not load the team.");
    } else {
      setEmployees(employeeResult.data as Employee[]);
      setReviews(reviewResult.data as Review[]);
      setLoadError("");
    }
    setLoading(false);
  }, []);

  useEffect(() => { void Promise.resolve().then(loadData); }, [loadData]);
  useEffect(() => {
    void Promise.resolve().then(() => {
      const now = new Date();
      setCurrentMonth(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-01`);
    });
  }, []);

  const reviewedThisMonth = useMemo(() => new Set(reviews.filter((review) => review.review_month === currentMonth).map((review) => review.employee_id)), [reviews, currentMonth]);
  const pendingCount = Math.max(0, employees.length - reviewedThisMonth.size);
  const completedPercent = employees.length ? Math.round(reviewedThisMonth.size / employees.length * 100) : 0;

  async function askCoach() {
    setCoach(null); setCoachError("");
    try {
      const response = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: "coach", scores: { outputQuality: scores[0], attendance: scores[1], teamwork: scores[2] }, comment }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The coach is unavailable right now.");
      setCoach(data as CoachResult);
    } catch (error) { setCoachError(error instanceof Error ? error.message : "The coach is unavailable right now."); }
  }

  async function submitReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeEmployee || !supabase || !currentMonth) return;
    setSaving(true); setNotice(""); setSaveError("");
    try {
      const { error } = await supabase.from("reviews").upsert({ employee_id: activeEmployee.id, review_month: currentMonth, output_quality: scores[0], attendance: scores[1], teamwork: scores[2], comment: comment.trim() }, { onConflict: "employee_id,review_month" });
      if (error) throw error;
      await loadData();
      const savedName = activeEmployee.name;
      setActiveEmployee(null); setCoach(null); setComment(""); setScores([3, 3, 3]);
      setNotice(`Monthly check-in saved for ${savedName}.`);
    } catch (error) {
      const message = error && typeof error === "object" && "message" in error && typeof error.message === "string"
        ? error.message
        : error instanceof Error ? error.message : "Could not save the check-in. Check your connection and try again.";
      setSaveError(message);
    } finally {
      setSaving(false);
    }
  }

  function openReview(employee: Employee) {
    const existing = reviews.find((review) => review.employee_id === employee.id && review.review_month === currentMonth);
    setActiveEmployee(employee);
    setScores(existing ? [existing.output_quality, existing.attendance, existing.teamwork] : [3, 3, 3]);
    setComment(existing?.comment ?? ""); setCoach(null); setCoachError(""); setSaveError("");
  }

  return (
    <div className="app-shell">
      <Topbar current="manager" />
      <main className="dashboard-main">
        <div className="page-heading-row"><div><div className="eyebrow"><span className="eyebrow-line" /> TEAM OVERVIEW</div><h1 className="page-title">Good morning, Alex <span className="wave">✳</span></h1><p className="page-subtitle">A little progress, noticed and nurtured.</p></div><div className="month-pill"><span className="month-dot" />{currentMonthLabel} check-in</div></div>

        {!isSupabaseConfigured && <div className="alert alert-warning">Connect Supabase to load your team and save check-ins. Add the project URL and publishable key to <code>.env.local</code>.</div>}
        {loadError && <div className="alert alert-warning">Could not reach Supabase: {loadError} <button className="text-button" onClick={() => void loadData()}>Try again</button></div>}
        {notice && <div className="alert alert-success"><CheckIcon />{notice}</div>}

        <section className="stat-grid" aria-label="Team check-in summary">
          <article className="stat-card"><div className="stat-label">TEAM MEMBERS <span className="stat-icon mint"><span className="tiny-people">••</span></span></div><div className="stat-value">{employees.length}<span className="stat-caption"> people</span></div><div className="stat-foot">One team, growing together</div></article>
          <article className="stat-card"><div className="stat-label">CHECK-INS COMPLETE <span className="stat-icon lavender"><CheckIcon /></span></div><div className="stat-value">{loading ? "—" : reviewedThisMonth.size}<span className="stat-caption"> of {employees.length}</span></div><div className="progress-track"><span style={{ width: `${completedPercent}%` }} /></div><div className="stat-foot">{completedPercent}% of this month’s check-ins</div></article>
          <article className="stat-card"><div className="stat-label">AWAITING YOUR REVIEW <span className="stat-icon peach"><ChartIcon /></span></div><div className="stat-value">{loading ? "—" : pendingCount}<span className="stat-caption"> to go</span></div><div className="stat-foot">Every conversation counts</div></article>
        </section>

        <section className="team-section">
          <div className="section-heading"><div><h2>Your people</h2><p>Take a moment to recognize the work behind the numbers.</p></div><span className="team-count">{employees.length} teammates</span></div>
          <div className="team-card">
            <div className="team-table-head"><span>TEAM MEMBER</span><span>THIS MONTH</span><span>LAST CHECK-IN</span><span /></div>
            {employees.map((employee, index) => {
              const employeeReviews = reviews.filter((review) => review.employee_id === employee.id).sort((a, b) => b.review_month.localeCompare(a.review_month));
              const currentReview = employeeReviews.find((review) => review.review_month === currentMonth);
              const lastReview = employeeReviews[0];
              const fullName = employee.name.split(" ");
              const initials = fullName.map((part) => part[0]).join("").slice(0, 2).toUpperCase();
              return <div className="team-row" key={employee.id}>
                <div className="team-person"><span className={`person-avatar avatar-${index % 5}`}>{initials}</span><span><strong>{employee.name}</strong><small>{employee.email}</small></span></div>
                <div><span className={currentReview ? "status-badge status-done" : "status-badge status-pending"}><i />{currentReview ? "Reviewed" : "Pending"}</span></div>
                <div className="last-review">{lastReview ? new Date(`${lastReview.review_month}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : <span className="muted">Not yet</span>}</div>
                <button className="button button-soft row-action" onClick={() => openReview(employee)}>{currentReview ? "Update review" : "Review teammate"}<ArrowIcon /></button>
              </div>;
            })}
            {loading && <div className="empty-state">Loading your team…</div>}
            {!loading && employees.length === 0 && <div className="empty-state">Your team will show up here.</div>}
          </div>
        </section>
        <footer className="page-footer"><span>CRYSTAL PEOPLE <i>·</i> PEOPLE, WITH PURPOSE</span><Link href="/">Switch workspace <ArrowIcon /></Link></footer>
      </main>

      {activeEmployee && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setActiveEmployee(null); }}>
        <section className="review-modal" role="dialog" aria-modal="true" aria-labelledby="review-title">
          <div className="modal-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> MONTHLY CHECK-IN</div><h2 id="review-title">A moment for {activeEmployee.name.split(" ")[0]}</h2><p>Share a fair, specific picture of this month.</p></div><button className="icon-close" onClick={() => setActiveEmployee(null)} aria-label="Close review">×</button></div>
          <form onSubmit={submitReview}>
            <div className="score-fields">{["Output quality", "Attendance", "Teamwork"].map((label, index) => <fieldset className="score-field" key={label}><legend>{label}</legend><div className="score-scale">{[1, 2, 3, 4, 5].map((score) => <button type="button" aria-label={`${label}: ${score} out of 5`} aria-pressed={scores[index] === score} className={scores[index] === score ? "score-button selected" : "score-button"} key={score} onClick={() => setScores((old) => old.map((value, i) => i === index ? score : value))}>{score}</button>)}</div><div className="scale-caption"><span>Needs support</span><span>Excellent</span></div></fieldset>)}</div>
            <label className="field-label" htmlFor="review-comment">Manager feedback</label><textarea id="review-comment" className="input comment-input" value={comment} onChange={(event) => setComment(event.target.value)} placeholder="What went well? What is one thing they can build on?" required rows={4} />
            <div className="ai-callout"><div className="ai-callout-icon"><SparkleIcon /></div><div className="ai-callout-copy"><strong>Make your feedback more helpful</strong><span>Get a quick AI check for consistency and clarity.</span></div><button type="button" className="button button-ai" onClick={() => void askCoach()}><SparkleIcon />Coach me</button></div>
            {coachError && <div className="alert alert-warning compact-alert">{coachError}</div>}
            {saveError && <div className="alert alert-warning compact-alert" role="alert">Review was not saved: {saveError}</div>}
            {coach && <div className="coach-result"><div className="coach-title"><SparkleIcon /> REVIEW COACH <span>Ready</span></div>{coach.flags.map((flag) => <p className="coach-flag" key={flag}>{flag}</p>)}<div className="coach-rewrite"><small>SUGGESTED REWRITE</small><p>{coach.rewrittenComment}</p></div><ul>{coach.tips.map((tip) => <li key={tip}>{tip}</li>)}</ul><button type="button" className="text-button" onClick={() => setComment(coach.rewrittenComment)}>Use this version</button></div>}
            <div className="modal-actions"><button type="button" className="button button-quiet" onClick={() => setActiveEmployee(null)}>Cancel</button><button type="submit" className="button button-primary" disabled={saving || !currentMonth || !isSupabaseConfigured}>{saving ? "Saving…" : "Save monthly check-in"}<ArrowIcon /></button></div>
          </form>
        </section>
      </div>}
    </div>
  );
}
