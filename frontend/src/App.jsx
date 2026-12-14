import { useEffect, useState } from "react";
import { API_URL, BUILD_ID, filterAnnouncements, filterResources, validateFeedback } from "./lib.js";

async function getJson(path) {
  const res = await fetch(`${API_URL}${path}`);
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json();
}

const CATEGORIES = ["all", "events", "membership", "notices"];

export default function App() {
  const [announcements, setAnnouncements] = useState([]);
  const [resources, setResources] = useState([]);
  const [apiBuild, setApiBuild] = useState("checking…");
  const [loadError, setLoadError] = useState("");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    Promise.all([getJson("/api/announcements"), getJson("/api/resources"), getJson("/api/version")])
      .then(([a, r, v]) => {
        setAnnouncements(a);
        setResources(r);
        setApiBuild(v.build_id);
      })
      .catch(() => {
        setLoadError("We could not reach the server. Refresh the page to try again.");
        setApiBuild("unavailable");
      });
  }, []);

  return (
    <>
      <header className="site-header">
        <a className="brand" href="#top">Community Portal</a>
        <nav aria-label="Main">
          <a href="#announcements">Announcements</a>
          <a href="#resources">Resources</a>
          <a href="#feedback">Feedback</a>
        </nav>
      </header>

      <main id="top">
        <section className="hero">
          <h1>News, notices and resources for our members, in one place.</h1>
          <p>
            Read the latest announcements, download the documents you need and tell us what we
            can do better. Everything here is kept up to date by the organisation's team.
          </p>
          <a className="button" href="#announcements">See what's new</a>
        </section>

        {loadError && <p role="alert" className="error-banner">{loadError}</p>}

        <section id="announcements" aria-labelledby="ann-h">
          <h2 id="ann-h">Announcements</h2>
          <div className="chips" role="group" aria-label="Filter by category">
            {CATEGORIES.map((c) => (
              <button key={c} className={c === category ? "chip on" : "chip"} aria-pressed={c === category}
                onClick={() => setCategory(c)}>
                {c === "all" ? "All" : c[0].toUpperCase() + c.slice(1)}
              </button>
            ))}
          </div>
          <ul className="announcements">
            {filterAnnouncements(announcements, category).map((a) => (
              <li key={a.id}>
                <time dateTime={a.date}>{a.date}</time>
                <h3>{a.title}</h3>
                <p>{a.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="resources" aria-labelledby="res-h">
          <h2 id="res-h">Resources</h2>
          <label className="field">
            <span>Search resources</span>
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. handbook" />
          </label>
          <ul className="resources">
            {filterResources(resources, query).map((r) => (
              <li key={r.id}>
                <span className="tag">{r.type}</span>
                <h3>{r.title}</h3>
                <p>{r.description}</p>
              </li>
            ))}
          </ul>
          {resources.length > 0 && filterResources(resources, query).length === 0 && (
            <p>No resources match "{query}". Try a different word.</p>
          )}
        </section>

        <FeedbackForm />
      </main>

      <footer className="site-footer">
        <span>Frontend build: <code data-testid="web-build">{BUILD_ID}</code></span>
        <span>API build: <code data-testid="api-build">{apiBuild}</code></span>
      </footer>
    </>
  );
}

function FeedbackForm() {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle");

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    const found = validateFeedback(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setStatus("sending");
    try {
      const res = await fetch(`${API_URL}/api/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) throw new Error();
      setStatus("sent");
      setForm({ name: "", email: "", message: "" });
    } catch {
      setStatus("failed");
    }
  }

  return (
    <section id="feedback" aria-labelledby="fb-h">
      <h2 id="fb-h">Send us feedback</h2>
      <form onSubmit={submit} noValidate>
        {["name", "email", "message"].map((key) => (
          <label className="field" key={key}>
            <span>{key[0].toUpperCase() + key.slice(1)}</span>
            {key === "message" ? (
              <textarea rows="4" value={form[key]} onChange={update(key)} />
            ) : (
              <input type={key === "email" ? "email" : "text"} value={form[key]} onChange={update(key)} />
            )}
            {errors[key] && <small role="alert">{errors[key]}</small>}
          </label>
        ))}
        <button className="button" disabled={status === "sending"}>
          {status === "sending" ? "Sending…" : "Send feedback"}
        </button>
        {status === "sent" && <p className="ok" role="status">Thank you. We received your feedback.</p>}
        {status === "failed" && <p role="alert">Your feedback was not sent. Please try again.</p>}
      </form>
    </section>
  );
}
