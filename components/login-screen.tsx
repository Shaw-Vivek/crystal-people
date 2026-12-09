"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowIcon, PeopleIcon, SparkleIcon } from "@/components/icons";
import { demoEmployees, manager } from "@/lib/people";
import { supabase } from "@/lib/supabase";
import type { Employee } from "@/lib/types";

export function LoginScreen() {
  const router = useRouter();
  const [employeeId, setEmployeeId] = useState(demoEmployees[0].id);
  const [signingIn, setSigningIn] = useState(false);
  const [loginError, setLoginError] = useState("");

  async function signIn(selectedPerson: Employee) {
    setLoginError("");
    setSigningIn(true);
    try {
      let person = selectedPerson;
      if (selectedPerson.role === "employee" && supabase && selectedPerson.email) {
        const { data, error } = await supabase
          .from("employees")
          .select("id,name,email,role")
          .eq("email", selectedPerson.email)
          .maybeSingle();
        if (error) throw error;
        if (!data) throw new Error("This employee is not in Supabase yet. Run the employee seed from supabase/schema.sql.");
        person = data as Employee;
      }
      localStorage.setItem("crystal-people-user", JSON.stringify(person));
      router.push(person.role === "manager" ? "/manager" : `/employee/${person.id}`);
    } catch (error) {
      const message = error && typeof error === "object" && "message" in error && typeof error.message === "string"
        ? error.message
        : "Could not open this profile. Check your Supabase connection and try again.";
      setLoginError(message);
    } finally {
      setSigningIn(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-copy">
        <div className="eyebrow"><span className="eyebrow-line" /> PEOPLE, WITH PURPOSE</div>
        <h1>Small check-ins.<br /><span>Meaningful growth.</span></h1>
        <p className="login-description">A thoughtful space for monthly feedback, clear conversations, and the progress that happens one step at a time.</p>
        <div className="login-note"><span className="note-icon"><SparkleIcon /></span><span>Good feedback makes good work visible.</span></div>
        <div className="login-orbit orbit-one" /><div className="login-orbit orbit-two" />
      </section>
      <section className="login-panel-wrap">
        <div className="login-panel">
          <div className="panel-icon"><PeopleIcon /></div>
          <div className="eyebrow panel-eyebrow">WELCOME TO CRYSTAL PEOPLE</div>
          <h2>Choose your workspace</h2>
          <p className="muted">Select a demo profile to get started.</p>
          <button className="role-choice manager-choice" disabled={signingIn} onClick={() => void signIn(manager)}>
            <span className="choice-avatar manager-avatar">AM</span><span className="choice-copy"><strong>Continue as manager</strong><small>Review check-ins and coach your team</small></span><ArrowIcon className="choice-arrow" />
          </button>
          <div className="choice-divider"><span />OR CHOOSE AN EMPLOYEE<span /></div>
          <label className="field-label" htmlFor="employee">Employee profile</label>
          <select id="employee" className="input" value={employeeId} onChange={(event) => setEmployeeId(event.target.value)}>
            {demoEmployees.map((employee) => <option key={employee.id} value={employee.id}>{employee.name}</option>)}
          </select>
          <button className="button button-primary full-width" disabled={signingIn} onClick={() => { const selected = demoEmployees.find((person) => person.id === employeeId); if (selected) void signIn(selected); }}>
            {signingIn ? "Opening profile…" : <>Continue as employee <ArrowIcon /></>}
          </button>
          {loginError && <div className="alert alert-warning compact-alert" role="alert">{loginError}</div>}
          <p className="demo-footnote">Demo sign-in · no password required</p>
        </div>
        <div className="login-footer">A calmer way to check in <span>·</span> Built for Crystal Group</div>
      </section>
    </main>
  );
}
