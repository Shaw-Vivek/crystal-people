"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowIcon, ChartIcon, SparkleIcon } from "@/components/icons";
import { Topbar } from "@/components/topbar";
import { demoEmployees } from "@/lib/people";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import type { Employee, Review } from "@/lib/types";

type TrendResult = { narrative: string; strengths: string[]; watchouts: string[]; actions: string[] };
const isUuid = (value: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export function EmployeeTimeline({ employeeId }: { employeeId: string }) {
  const [employee, setEmployee] = useState<Employee | null>(demoEmployees.find((person) => person.id === employeeId) ?? null);
  const [resolvedEmployeeId, setResolvedEmployeeId] = useState(() => isUuid(employeeId) ? employeeId : "");
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [trend, setTrend] = useState<TrendResult | null>(null);
  const [trendError, setTrendError] = useState("");
  const [generating, setGenerating] = useState(false);

  const latestReview = reviews[0];
  const previousReview = reviews[1];
  const progressDimensions = latestReview ? [
    { label: "Output quality", current: latestReview.output_quality, previous: previousReview?.output_quality, tip: "Before your next task, agree on what a strong result should include." },
    { label: "Attendance", current: latestReview.attendance, previous: previousReview?.attendance, tip: "Choose one routine that helps you feel prepared at the start of your workday." },
    { label: "Teamwork", current: latestReview.teamwork, previous: previousReview?.teamwork, tip: "Share an early update or offer help on one shared task this week." },
  ] : [];
  const biggestStep = progressDimensions.filter((item) => item.previous !== undefined).sort((a, b) => (b.current - b.previous!) - (a.current - a.previous!))[0];
  const nextFocus = [...progressDimensions].sort((a, b) => a.current - b.current)[0];

  useEffect(() => {
    if (resolvedEmployeeId) return;
    const client = supabase;
    if (!client) {
      void Promise.resolve().then(() => setResolvedEmployeeId(employeeId));
      return;
    }
    const demoEmployee = demoEmployees.find((person) => person.id === employeeId);
    if (!demoEmployee?.email) {
      void Promise.resolve().then(() => {
        setError("This employee profile could not be matched to a Supabase record.");
        setLoading(false);
      });
      return;
    }
    void Promise.resolve().then(async () => {
      try {
        const { data, error: lookupError } = await client
          .from("employees")
          .select("id,name,email,role")
          .eq("email", demoEmployee.email)
          .maybeSingle();
        if (lookupError) throw lookupError;
        if (!data) {
          setError("This employee is not in Supabase. Run the employee seed from supabase/schema.sql.");
          setLoading(false);
        } else {
          setEmployee(data as Employee);
          setResolvedEmployeeId(data.id);
        }
      } catch (lookupError) {
        const message = lookupError && typeof lookupError === "object" && "message" in lookupError && typeof lookupError.message === "string"
          ? lookupError.message
          : "Could not find this employee in Supabase.";
        setError(message);
        setLoading(false);
      }
    });
  }, [employeeId, resolvedEmployeeId]);

  const load = useCallback(async () => {
    if (!supabase) { setLoading(false); return; }
    if (!resolvedEmployeeId) return;
    const [personResult, reviewResult] = await Promise.all([
      supabase.from("employees").select("id,name,email,role").eq("id", resolvedEmployeeId).maybeSingle(),
      supabase.from("reviews").select("id,employee_id,review_month,output_quality,attendance,teamwork,comment,created_at").eq("employee_id", resolvedEmployeeId).order("review_month", { ascending: false }),
    ]);
    if (personResult.error || reviewResult.error) setError(personResult.error?.message ?? reviewResult.error?.message ?? "Could not load your check-ins.");
    else {
      if (personResult.data) setEmployee(personResult.data as Employee);
      setReviews(reviewResult.data as Review[]);
    }
    setLoading(false);
  }, [resolvedEmployeeId]);

  useEffect(() => { void Promise.resolve().then(load); }, [load]);

  async function generateTrend() {
    setGenerating(true); setTrend(null); setTrendError("");
    try {
      const response = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode: "trend", reviews: reviews.slice(0, 3).map(({ review_month, output_quality, attendance, teamwork, comment }) => ({ review_month, output_quality, attendance, teamwork, comment })) }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Your trend summary is unavailable right now.");
      setTrend(data as TrendResult);
    } catch (requestError) { setTrendError(requestError instanceof Error ? requestError.message : "Your trend summary is unavailable right now."); }
    setGenerating(false);
  }

  const initials = employee?.name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase() ?? "CP";

  return (
    <div className="app-shell">
      <Topbar current="employee" />
      <main className="employee-main">
        {!isSupabaseConfigured && <div className="alert alert-warning">Connect Supabase to see saved feedback. Add the project URL and publishable key to <code>.env.local</code>.</div>}
        {error && <div className="alert alert-warning">Could not load your check-ins: {error} <button className="text-button" onClick={() => void load()}>Try again</button></div>}
        <section className="employee-hero"><div className="employee-hero-orb" /><div className="employee-intro"><div className="eyebrow"><span className="eyebrow-line" /> YOUR GROWTH, AT A GLANCE</div><h1>Your progress has a story.</h1><p>Every check-in is a small marker of how far you’ve come.</p></div><div className="employee-card"><span className="employee-avatar">{initials}</span><div><strong>{employee?.name ?? "Employee"}</strong><small>Crystal Group <i>·</i> Team member</small></div><span className="employee-active"><i /> Active</span></div></section>

        <div className="employee-overview"><section className="timeline-section"><div className="section-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> THE JOURNEY</div><h2>Your monthly check-ins</h2><p>Thoughtful feedback, saved for you to look back on.</p></div><span className="review-count">{reviews.length} {reviews.length === 1 ? "check-in" : "check-ins"}</span></div>
          {!loading && latestReview && <section className="progress-card" aria-labelledby="progress-title">
            <div className="progress-card-heading"><span className="growth-icon"><ChartIcon /></span><div><div className="eyebrow">YOUR GROWTH LOOP</div><h3 id="progress-title">Progress since your last check-in</h3></div><span className="progress-period">{previousReview ? `${new Date(`${previousReview.review_month}T00:00:00`).toLocaleDateString("en-US", { month: "short" })} → ${new Date(`${latestReview.review_month}T00:00:00`).toLocaleDateString("en-US", { month: "short" })}` : "First check-in"}</span></div>
            {previousReview ? <>
              <div className="progress-metrics">{progressDimensions.map((item) => {
                const delta = item.current - item.previous!;
                const change = delta > 0 ? `+${delta}` : `${delta}`;
                return <div className="progress-metric" key={item.label}><span>{item.label}</span><strong>{item.current}<small> / 5</small></strong><span className={`progress-change ${delta > 0 ? "change-up" : delta < 0 ? "change-down" : "change-steady"}`}>{delta > 0 ? "↑" : delta < 0 ? "↓" : "→"} {delta === 0 ? "Steady" : `${change} point${Math.abs(delta) === 1 ? "" : "s"}`}</span></div>;
              })}</div>
              <div className="progress-story"><div><span className="story-label">A step forward</span><p>{biggestStep && biggestStep.current > biggestStep.previous! ? `${biggestStep.label} is up ${biggestStep.current - biggestStep.previous!} point${biggestStep.current - biggestStep.previous! === 1 ? "" : "s"} since your last check-in.` : "Your ratings stayed steady. Consistency is progress too."}</p></div><div><span className="story-label">A small next step</span><p>{nextFocus?.tip}</p></div></div>
            </> : <p className="progress-first-note">Your first check-in is saved. After your next one, you’ll see how each score changed and get a small, practical idea to carry forward.</p>}
          </section>}
          {loading && <div className="timeline-card empty-state">Gathering your check-ins…</div>}
          {!loading && reviews.length === 0 && <div className="timeline-card empty-state"><span className="empty-icon"><ChartIcon /></span><strong>Your story starts here.</strong><p>Your manager’s monthly feedback will appear here.</p></div>}
          {!loading && reviews.length > 0 && <div className="timeline-list">{reviews.map((review, index) => {
            const month = new Date(`${review.review_month}T00:00:00`).toLocaleDateString("en-US", { month: "long", year: "numeric" });
            const score = ((review.output_quality + review.attendance + review.teamwork) / 3).toFixed(1);
            return <article className="timeline-entry" key={review.id}><div className="timeline-rail"><span className={index === 0 ? "timeline-dot latest-dot" : "timeline-dot"} />{index !== reviews.length - 1 && <span className="timeline-line" />}</div><div className="timeline-card"><div className="review-card-head"><div><span className="review-month">{month}</span>{index === 0 && <span className="latest-tag">LATEST</span>}</div><span className="average-score"><strong>{score}</strong><small> / 5</small></span></div><div className="score-summary">{[["Output quality", review.output_quality], ["Attendance", review.attendance], ["Teamwork", review.teamwork]].map(([label, value]) => <div className="mini-score" key={label}><span>{label}</span><div className="mini-score-track"><i style={{ width: `${Number(value) * 20}%` }} /></div><strong>{value}</strong></div>)}</div><div className="manager-note"><span className="note-quote">“</span><div><small>NOTE FROM YOUR MANAGER</small><p>{review.comment}</p></div></div></div></article>;
          })}</div>}
        </section>

        <aside className="growth-aside"><div className="growth-card"><div className="growth-icon"><SparkleIcon /></div><div className="eyebrow">A LOOK AT THE BIGGER PICTURE</div><h3>Little steps add up.</h3><p>See the themes in your recent check-ins and get a few practical ideas for what to try next.</p><button className="button button-primary full-width" onClick={() => void generateTrend()} disabled={generating || reviews.length === 0}>{generating ? "Finding the themes…" : <>Reflect on my progress <ArrowIcon /></>}</button><div className="growth-privacy"><span />Your check-ins stay with your team</div></div><div className="support-card"><span className="support-star">✳</span><p>Growth isn’t always a straight line.</p><small>Keep showing up. It matters.</small></div></aside></div>

        {trendError && <div className="alert alert-warning trend-error">{trendError}<button className="text-button" onClick={() => void generateTrend()}>Try again</button></div>}
        {trend && <section className="trend-result"><div className="trend-result-heading"><span className="growth-icon"><SparkleIcon /></span><div><div className="eyebrow">YOUR THREE-MONTH REFLECTION</div><h2>A few themes to carry forward</h2></div><button className="text-button" onClick={() => setTrend(null)}>Close</button></div><p className="trend-narrative">{trend.narrative}</p><div className="trend-columns"><div><h3>Strengths</h3><ul>{trend.strengths.map((item) => <li key={item}>{item}</li>)}</ul></div><div><h3>Things to watch</h3><ul>{trend.watchouts.map((item) => <li key={item}>{item}</li>)}</ul></div><div><h3>Try next</h3><ul>{trend.actions.map((item) => <li key={item}>{item}</li>)}</ul></div></div></section>}
        <footer className="page-footer"><span>CRYSTAL PEOPLE <i>·</i> YOUR STORY, STILL UNFOLDING</span><Link href="/">Switch workspace <ArrowIcon /></Link></footer>
      </main>
    </div>
  );
}
