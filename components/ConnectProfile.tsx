"use client";

import { useState } from "react";
import type { FffProfile } from "@/lib/fff";

// Flag Football Finder's own "Create a Profile" page.
const FFF_CREATE = "https://www.flagfootballfinder.com/athlete-profile";

export default function ConnectProfile({
  token,
  first,
  last,
  current: initialCurrent,
  candidates,
}: {
  token: string;
  first: string;
  last: string;
  current: FffProfile | null;
  candidates: FffProfile[];
}) {
  const [current, setCurrent] = useState(initialCurrent);
  const [choosing, setChoosing] = useState(!initialCurrent);
  const [list, setList] = useState(candidates);
  const [qFirst, setQFirst] = useState(first);
  const [qLast, setQLast] = useState(last);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [justLinked, setJustLinked] = useState(false);

  async function post(body: object) {
    const r = await fetch("/api/connect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, ...body }),
    });
    const json = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(json.error ?? "Something went wrong. Try again.");
    return json;
  }

  async function search(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy("search");
    try {
      const res = await post({ search: { first: qFirst, last: qLast } });
      setList(res.profiles);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function connect(p: FffProfile) {
    setError(null);
    setBusy(p.id);
    try {
      const res = await post({ fffId: p.id });
      setCurrent(res.profile);
      setChoosing(false);
      setJustLinked(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }

  const facts = (p: FffProfile) =>
    [p.gradYear ? `Class of ${p.gradYear}` : null, p.place, p.positions].filter(Boolean).join(" · ");

  if (current && !choosing) {
    return (
      <div className="pool-event">
        <div className="reg-card">
          <p className="reg-step-kicker">{justLinked ? "Connected" : "Her connected profile"}</p>
          <h2 className="pool-name">{current.name}</h2>
          <p className="reg-fineprint">{facts(current)}</p>
          {current.film && <span className="pool-badge">Film</span>}
          <p className="reg-fineprint" style={{ marginTop: 14 }}>
            College coaches in the coach hub can open this profile from {first}&apos;s card.
            Keep it current on Flag Football Finder; changes show automatically.
          </p>
          <p className="connect-actions">
            <a className="btn btn-red" href={current.url} target="_blank" rel="noopener">
              View Profile
            </a>
            <button type="button" className="btn btn-ghost" onClick={() => setChoosing(true)}>
              Not Her? Change It
            </button>
          </p>
        </div>
      </div>
    );
  }

  const none = list.length === 0;
  const createBlock = (
    <div className="pool-event">
      <p className="reg-step-kicker">{none ? `Create ${first}'s profile` : "No profile yet?"}</p>
      <div className="reg-card">
        <p className="reg-fineprint">
          {none
            ? `We didn't find a Flag Football Finder profile for ${first}. Create one so coaches can open her film and details, then come back to this page and tap "This Is Her".`
            : `Create ${first}'s profile on Flag Football Finder, then come back to this page to connect it.`}
        </p>
        <p style={{ marginTop: 16 }}>
          <a className="btn btn-red" href={FFF_CREATE} target="_blank" rel="noopener">
            Create Her Profile
          </a>
        </p>
        {none && (
          <p className="reg-fineprint" style={{ marginTop: 14 }}>
            Already has one? It may be set to private or listed under a different name.
            Search below.
          </p>
        )}
      </div>
    </div>
  );

  return (
    <>
      {error && <p className="reg-notice">{error}</p>}

      {none && createBlock}

      {!none && (
      <div className="pool-event">
        <p className="reg-step-kicker">Is one of these {first}?</p>
        {list.length ? (
          <div className="pool-grid">
            {list.map((p) => (
              <article key={p.id} className="pool-card">
                <h2 className="pool-name">{p.name}</h2>
                <p className="reg-fineprint">{facts(p) || "Flag Football Finder profile"}</p>
                {p.film && <span className="pool-badge">Film</span>}
                <p className="connect-actions">
                  <button
                    type="button"
                    className="btn btn-red"
                    disabled={busy !== null}
                    onClick={() => connect(p)}
                  >
                    {busy === p.id ? "Saving…" : "This Is Her"}
                  </button>
                  <a className="connect-view" href={p.url} target="_blank" rel="noopener">
                    View profile
                  </a>
                </p>
              </article>
            ))}
          </div>
        ) : (
          <div className="reg-card">
            <p className="reg-fineprint">
              We didn&apos;t find a public Flag Football Finder profile under that name.
            </p>
          </div>
        )}
        <p className="reg-fineprint" style={{ marginTop: 12 }}>
          Only public profiles are listed, so coaches can open them.
        </p>
      </div>
      )}

      <div className="pool-event">
        <p className="reg-step-kicker">Search another name</p>
        <form className="reg-card" onSubmit={search}>
          <fieldset className="reg-fields">
            <label>
              First name
              <input type="text" value={qFirst} onChange={(e) => setQFirst(e.target.value)} />
            </label>
            <label>
              Last name
              <input type="text" value={qLast} onChange={(e) => setQLast(e.target.value)} />
            </label>
          </fieldset>
          <p style={{ marginTop: 18 }}>
            <button type="submit" className="btn btn-ghost" disabled={busy !== null}>
              {busy === "search" ? "Searching…" : "Search"}
            </button>
          </p>
        </form>
      </div>

      {list.length > 0 && createBlock}

      {current && (
        <p className="reg-fineprint">
          <button type="button" className="connect-view" onClick={() => setChoosing(false)}>
            Keep her current profile ({current.name})
          </button>
        </p>
      )}
    </>
  );
}
