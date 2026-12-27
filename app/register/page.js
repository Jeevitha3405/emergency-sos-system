"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MedicalFields, PersonalFields } from "@/components/DetailFields";
import {
  DETAIL_LABELS,
  EMPTY_DETAILS,
  MEDICAL_DETAILS,
  PERSONAL_DETAILS,
} from "@/lib/emergency-details";
import { requestJson } from "@/lib/request";

const STEPS = [
  {
    name: "Account",
    title: "Create your account",
    intro: "You will use this email and password to log in.",
  },
  {
    name: "About you",
    title: "About you",
    intro: "This helps people find and recognise you. Everything is optional.",
  },
  {
    name: "Medical",
    title: "Medical details",
    intro: "Doctors and ambulance staff often ask for these. Everything is optional.",
  },
  {
    name: "Review",
    title: "Check your details",
    intro: "You can change these later from your profile.",
  },
];

const LAST_STEP = STEPS.length - 1;

function ReviewSection({ title, rows, onEdit }) {
  const filled = rows.filter(([, value]) => value);

  return (
    <section className="review-section">
      <h2>{title}</h2>
      <button
        type="button"
        className="review-edit"
        onClick={onEdit}
        aria-label={`Edit ${title}`}
      >
        Edit
      </button>

      {filled.length === 0 ? (
        <p>Nothing added</p>
      ) : (
        <dl className="detail-list">
          {filled.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}

export default function RegisterPage() {
  const router = useRouter();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
  });
  const [details, setDetails] = useState(EMPTY_DETAILS);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const titleRef = useRef(null);
  const previousStep = useRef(0);

  // Start each step at its title, for the eye and for screen readers.
  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    window.scrollTo(0, 0);
    titleRef.current.focus({ preventScroll: true });
  }, [step]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function changeDetail(field, value) {
    setDetails((previous) => ({ ...previous, [field]: value }));
  }

  function goTo(number) {
    setError("");
    setStep(number);
  }

  async function createAccount() {
    setLoading(true);
    setError("");

    try {
      await requestJson("/api/auth/register", {
        method: "POST",
        body: { ...form, details },
      });
      setMessage("Account created! Taking you to the login page...");

      setTimeout(() => {
        router.push("/login");
      }, 1000);
    } catch (error) {
      // The email is on the first step, so take the user there to change it.
      if (error.status === 409) setStep(0);
      setError(error.message);
      setLoading(false);
    }
  }

  // The browser checks the fields of the current step before this runs.
  function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;

    if (step === LAST_STEP) {
      createAccount();
    } else if (step === 0 && !form.name.trim()) {
      setError("Please enter your name");
    } else {
      goTo(step + 1);
    }
  }

  const rowsFor = (fields) =>
    fields.map((field) => [DETAIL_LABELS[field], details[field].trim()]);
  const personalRows = [["Phone", form.phone.trim()], ...rowsFor(PERSONAL_DETAILS)];
  const medicalRows = rowsFor(MEDICAL_DETAILS);

  const isEmpty = (rows) => rows.every(([, value]) => !value);
  const canSkip =
    (step === 1 && isEmpty(personalRows)) ||
    (step === 2 && isEmpty(medicalRows));

  let nextLabel = canSkip ? "Skip for now" : "Continue";
  if (step === LAST_STEP) {
    nextLabel = loading ? "Creating account..." : "Create account";
  }

  return (
    <main className="auth-container">
      <form className="auth-card register-card" onSubmit={handleSubmit}>
        <ol className="steps" aria-label="Progress">
          {STEPS.map(({ name }, index) => (
            <li
              key={name}
              className={index <= step ? "step-reached" : undefined}
              aria-current={index === step ? "step" : undefined}
            >
              {name}
            </li>
          ))}
        </ol>

        {/* The key restarts the animation on every step. */}
        <div className="step-body" key={step}>
          <p className="step-count">Step {step + 1} of {STEPS.length}</p>
          <h1 ref={titleRef} tabIndex={-1}>{STEPS[step].title}</h1>
          <p className="step-intro">{STEPS[step].intro}</p>

          {step === 0 && (
            <>
              <div className="field">
                <label htmlFor="name">Full name</label>
                <input
                  id="name"
                  type="text"
                  name="name"
                  autoComplete="name"
                  maxLength={100}
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="email">Email address</label>
                <input
                  id="email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  maxLength={150}
                  value={form.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  name="password"
                  autoComplete="new-password"
                  value={form.password}
                  onChange={handleChange}
                  minLength={8}
                  aria-describedby="password-hint"
                  required
                />
                <p id="password-hint" className="profile-hint">
                  At least 8 characters
                </p>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div className="field">
                <label htmlFor="phone">Phone number</label>
                <input
                  id="phone"
                  type="tel"
                  name="phone"
                  autoComplete="tel"
                  maxLength={20}
                  value={form.phone}
                  onChange={handleChange}
                />
              </div>

              <PersonalFields
                prefix="register"
                values={details}
                onChange={changeDetail}
              />
            </>
          )}

          {step === 2 && (
            <MedicalFields
              prefix="register"
              values={details}
              onChange={changeDetail}
            />
          )}

          {step === LAST_STEP && (
            <>
              <ReviewSection
                title="Account"
                rows={[["Name", form.name.trim()], ["Email", form.email.trim()]]}
                onEdit={() => goTo(0)}
              />
              <ReviewSection
                title="About you"
                rows={personalRows}
                onEdit={() => goTo(1)}
              />
              <ReviewSection
                title="Medical"
                rows={medicalRows}
                onEdit={() => goTo(2)}
              />
            </>
          )}

          {step > 0 && (
            <p className="privacy-note">
              When you press SOS, your contacts get an email with a private
              link. Anyone with that link can see these details for 24 hours.
            </p>
          )}
        </div>

        {message && <p className="form-message" role="status">{message}</p>}
        {error && <p className="error-text" role="alert">{error}</p>}

        <div className="step-actions">
          {step > 0 && (
            <button
              type="button"
              className="step-back"
              onClick={() => goTo(step - 1)}
              disabled={loading}
            >
              Back
            </button>
          )}
          <button type="submit" disabled={loading} aria-busy={loading}>
            {nextLabel}
          </button>
        </div>

        {step === 0 && (
          <p>
            Already have an account?{" "}
            <a href="/login">Login here</a>
          </p>
        )}
      </form>
    </main>
  );
}
