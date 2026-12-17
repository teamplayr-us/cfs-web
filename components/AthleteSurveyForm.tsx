"use client";

import { useState } from "react";
import {
  DALLAS_PROGRAMS,
  EMPTY_SURVEY,
  FUTURE_EVENTS,
  OFFER_OPTIONS,
  RATINGS,
  RatingKey,
  SHARE_OPTIONS,
  SurveyData,
  SurveyErrors,
  TOOK_PART,
  validateSurvey,
} from "@/lib/athleteSurvey";

type ListKey = "tookPartIn" | "programs" | "futureEvents";

function Scale({
  value,
  from,
  to,
  onChange,
  name,
}: {
  value: number | null | undefined;
  from: number;
  to: number;
  onChange: (n: number) => void;
  name: string;
}) {
  const nums = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  return (
    <div className={`survey-scale${to - from > 5 ? " survey-scale-wide" : ""}`} role="radiogroup" aria-label={name}>
      {nums.map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          className={value === n ? "on" : ""}
          onClick={() => onChange(n)}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

function Choice({
  options,
  value,
  onChange,
  name,
}: {
  options: readonly string[];
  value: string;
  onChange: (v: string) => void;
  name: string;
}) {
  return (
    <div className="reg-checks">
      {options.map((o) => (
        <label key={o} className="reg-check">
          <input type="radio" name={name} checked={value === o} onChange={() => onChange(o)} />
          {o}
        </label>
      ))}
    </div>
  );
}

export default function AthleteSurveyForm() {
  const [data, setData] = useState<SurveyData>(EMPTY_SURVEY);
  const [errors, setErrors] = useState<SurveyErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function set<K extends keyof SurveyData>(key: K, value: SurveyData[K]) {
    setData((d) => ({ ...d, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    setSubmitError(null);
  }
  function toggle(key: ListKey, value: string, on: boolean) {
    set(key, on ? [...data[key], value] : data[key].filter((v) => v !== value));
  }
  function rate(key: RatingKey, n: number) {
    set("ratings", { ...data.ratings, [key]: data.ratings[key] === n ? undefined : n });
  }

  async function submit() {
    const fieldErrors = validateSurvey(data);
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) {
      setSubmitError("Some answers need attention.");
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/survey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data }),
      });
      const body = await res.json();
      if (!res.ok) {
        setSubmitError(body.error ?? "Something went wrong. Please try again.");
        if (body.fields) setErrors(body.fields);
        setSubmitting(false);
        return;
      }
      setDone(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setSubmitError("Couldn't reach the server. Please try again.");
      setSubmitting(false);
    }
  }

  const err = (key: keyof SurveyData) =>
    errors[key] ? <span className="reg-err">{errors[key]}</span> : null;

  if (done) {
    return (
      <div className="reg-card">
        <p className="reg-step-kicker">Thank you</p>
        <ul className="reg-next">
          <li>Your answers for {data.athlete.trim()} are in.</li>
          <li>Had more than one athlete in Dallas? Fill in the survey once for each.</li>
        </ul>
        <p className="reg-fineprint">
          <a href="/survey/dallas" onClick={(e) => { e.preventDefault(); setData(EMPTY_SURVEY); setSubmitting(false); setDone(false); }}>
            Fill it in for another athlete
          </a>{" "}
          · Questions? Email{" "}
          <a href="mailto:info@collegeflagshowcase.com">info@collegeflagshowcase.com</a>.
        </p>
      </div>
    );
  }

  return (
    <div className="reg-card">
      <p className="reg-step-kicker">About your athlete</p>
      <fieldset className="reg-fields">
        <legend className="reg-legend">About your athlete</legend>
        <div className="reg-grid">
          <label>
            Athlete&apos;s name{err("athlete")}
            <input type="text" value={data.athlete} onChange={(e) => set("athlete", e.target.value)} />
          </label>
          <label>
            Parent or guardian email{err("email")}
            <input
              type="email"
              autoComplete="email"
              value={data.email}
              onChange={(e) => set("email", e.target.value)}
            />
          </label>
        </div>
        <p className="reg-fineprint" style={{ marginTop: 0 }}>
          Use the email you registered with, so we can match your answers to your athlete.
        </p>
        <div className="reg-positions">
          <span className="reg-sublabel">What did your athlete take part in?{err("tookPartIn")}</span>
          <div className="reg-checks">
            {TOOK_PART.map((o) => (
              <label key={o} className="reg-check">
                <input
                  type="checkbox"
                  checked={data.tookPartIn.includes(o)}
                  onChange={(e) => toggle("tookPartIn", o, e.target.checked)}
                />
                {o}
              </label>
            ))}
          </div>
        </div>
      </fieldset>

      <p className="reg-step-kicker" style={{ marginTop: 32 }}>The experience</p>
      <fieldset className="reg-fields">
        <legend className="reg-legend">The experience</legend>
        <p className="reg-fineprint" style={{ marginTop: 0 }}>
          1 = poor, 5 = excellent. Skip anything your athlete didn&apos;t take part in.
        </p>
        <div className="survey-q">
          <span className="reg-sublabel">Overall experience{err("overall")}</span>
          <Scale name="Overall experience" from={1} to={5} value={data.overall || null} onChange={(n) => set("overall", n)} />
        </div>
        {RATINGS.map(({ key, label }) => (
          <div className="survey-q" key={key}>
            <span className="reg-sublabel">{label} (optional)</span>
            <Scale name={label} from={1} to={5} value={data.ratings[key]} onChange={(n) => rate(key, n)} />
          </div>
        ))}
        <div className="survey-q">
          <span className="reg-sublabel">
            How likely are you to recommend College Flag Showcase to another athlete?{err("recommend")}
          </span>
          <Scale name="Likely to recommend" from={0} to={10} value={data.recommend} onChange={(n) => set("recommend", n)} />
          <div className="survey-scale-ends"><span>Not at all likely</span><span>Extremely likely</span></div>
        </div>
      </fieldset>

      <p className="reg-step-kicker" style={{ marginTop: 32 }}>College coaches</p>
      <fieldset className="reg-fields">
        <legend className="reg-legend">College coaches</legend>
        <div className="survey-q">
          <span className="reg-sublabel">
            Did your athlete talk with any college coaches during the event?{err("talkedWithCoaches")}
          </span>
          <Choice name="talked" options={["Yes", "No"]} value={data.talkedWithCoaches} onChange={(v) => set("talkedWithCoaches", v as "Yes" | "No")} />
        </div>
        {data.talkedWithCoaches === "Yes" && (
          <>
            <div className="reg-positions">
              <span className="reg-sublabel">Which programs? Select all that apply.{err("programs")}</span>
              <div className="reg-checks">
                {DALLAS_PROGRAMS.map((p) => (
                  <label key={p} className="reg-check">
                    <input
                      type="checkbox"
                      checked={data.programs.includes(p)}
                      onChange={(e) => toggle("programs", p, e.target.checked)}
                    />
                    {p}
                  </label>
                ))}
              </div>
            </div>
            <label>
              Any programs not listed? (optional)
              <input type="text" value={data.otherPrograms} onChange={(e) => set("otherPrograms", e.target.value)} />
            </label>
          </>
        )}
        <div className="survey-q">
          <span className="reg-sublabel">
            Has a college coach reached out since the event? Email, call, text or DM.{err("contactedSince")}
          </span>
          <Choice name="contacted" options={["Yes", "No"]} value={data.contactedSince} onChange={(v) => set("contactedSince", v as "Yes" | "No")} />
        </div>
        <div className="survey-q">
          <span className="reg-sublabel">Has your athlete received an offer?{err("offer")}</span>
          <Choice name="offer" options={OFFER_OPTIONS} value={data.offer} onChange={(v) => set("offer", v)} />
        </div>
        {data.offer && data.offer !== "Not yet" && (
          <>
            <label>
              Offer details: which program, and what was offered?
              <textarea rows={3} value={data.offerDetails} onChange={(e) => set("offerDetails", e.target.value)} />
            </label>
            <div className="survey-q">
              <span className="reg-sublabel">May we share your athlete&apos;s recruiting news on our social media?</span>
              <Choice name="share" options={SHARE_OPTIONS} value={data.shareOk} onChange={(v) => set("shareOk", v)} />
            </div>
          </>
        )}
      </fieldset>

      <p className="reg-step-kicker" style={{ marginTop: 32 }}>Your feedback</p>
      <fieldset className="reg-fields">
        <legend className="reg-legend">Your feedback</legend>
        <label>
          What was the best part of the weekend? (optional)
          <textarea rows={3} value={data.bestPart} onChange={(e) => set("bestPart", e.target.value)} />
        </label>
        <label>
          What should we improve? (optional)
          <textarea rows={3} value={data.improve} onChange={(e) => set("improve", e.target.value)} />
        </label>
        <div className="reg-positions">
          <span className="reg-sublabel">Which upcoming events would your athlete be interested in? (optional)</span>
          <div className="reg-checks">
            {FUTURE_EVENTS.map((c) => (
              <label key={c} className="reg-check">
                <input
                  type="checkbox"
                  checked={data.futureEvents.includes(c)}
                  onChange={(e) => toggle("futureEvents", c, e.target.checked)}
                />
                {c}
              </label>
            ))}
          </div>
        </div>
        {/* honeypot — hidden from humans, bots fill it */}
        <label className="reg-hp" aria-hidden="true">
          Website
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={data.website}
            onChange={(e) => set("website", e.target.value)}
          />
        </label>
      </fieldset>

      {submitError && <p className="reg-err-block">{submitError}</p>}
      <div className="reg-actions">
        <button type="button" className="btn btn-red" onClick={submit} disabled={submitting}>
          {submitting ? "Sending…" : "Submit"}
        </button>
      </div>
    </div>
  );
}
