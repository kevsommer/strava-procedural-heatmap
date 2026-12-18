import { Link } from "react-router-dom";
import { createNetwork, walkRoute, type XY } from "../../data/routes";
import "./Landing.css";

// Made-up runs for the preview: the same street network and walker as the demo.
function makeRoutes(): string[] {
  let seed = 11;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const net = createNetwork(34, 5, 0.3);
  const starts: [number, number][] = [[0, 0], [7, 3], [-7, 2], [12, -4], [-12, -3], [3, -6]];
  return Array.from({ length: 22 }, (_, n) => {
    const pts: XY[] = walkRoute(net, rand, starts[n % starts.length], 600 + rand() * 900);
    return pts.map(([x, y], i) => `${i ? "L" : "M"}${(x + 600).toFixed(1)} ${(y + 280).toFixed(1)}`).join(" ");
  });
}
const ROUTES = makeRoutes();

const Icon = ({ children }: { children: React.ReactNode }) => (
  <svg className="landing__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

const STEPS = [
  { title: "Bring your runs", text: "Upload your Strava export or start with the demo. There's nothing to sign up for." },
  { title: "Press play", text: "Every run is drawn in the order you ran it. Streets you repeat build up and glow." },
  { title: "Make it yours", text: "Slow it down, jump to any date, pick your colours and map style, then take a screenshot." },
];

const FEATURES = [
  { title: "Time travel", text: "Drag the timeline or jump to a date. Your whole running history is one scrub away.", icon: <><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></> },
  { title: "Your speed", text: "From a slow stroll through the years to a hundred runs a second. Space pauses, arrows step.", icon: <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" /> },
  { title: "Your look", text: "Dark, light or plain streets, any line colour, thin and crisp or thick and glowing.", icon: <><line x1="4" y1="6" x2="20" y2="6" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="18" x2="20" y2="18" /><circle cx="9" cy="6" r="2" fill="currentColor" /><circle cx="15" cy="12" r="2" fill="currentColor" /><circle cx="8" cy="18" r="2" fill="currentColor" /></> },
  { title: "Private by design", text: "Files are read in your browser. Nothing you load is sent to a server or stored.", icon: <><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></> },
];

const Landing = () => (
  <div className="landing">
    <header className="landing__header">
      <div className="landing__container landing__header-inner">
        <span className="landing__logo">Run Replay</span>
        <a className="btn btn--outline btn--sm" href="https://github.com/kevsommer/strava-procedural-heatmap" target="_blank" rel="noreferrer">
          GitHub
        </a>
      </div>
    </header>

    <main>
      <section className="landing__container landing__hero">
        <span className="badge landing__pill">Free and open source</span>
        <h1>Every run you've ever done, on one map.</h1>
        <p className="landing__lead">
          Watch years of training draw themselves across your city, one route at a time. The streets you love build up and glow every time you
          run them again.
        </p>
        <div className="landing__actions">
          <Link className="btn btn--primary btn--lg" to="/demo">Watch the demo</Link>
          <Link className="btn btn--outline btn--lg" to="/upload">Upload Strava export</Link>
          <button className="btn btn--outline btn--lg" disabled aria-disabled="true">
            Connect with Strava <span className="badge badge--secondary">Coming soon</span>
          </button>
        </div>
        <p className="landing__fine">No account needed. Your data never leaves your browser.</p>
      </section>

      <section className="landing__container">
        <div className="landing__preview">
          <svg viewBox="0 0 1200 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            {ROUTES.map((d, i) => (
              <path key={i} d={d} pathLength={1} style={{ animationDelay: `${0.2 + i * 0.22}s` }} />
            ))}
          </svg>
        </div>
      </section>

      <section className="landing__container landing__section">
        <h2>How it works</h2>
        <ol className="landing__grid landing__grid--3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="landing__card">
              <span className="landing__step">{i + 1}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="landing__container landing__section">
        <h2>Made for watching</h2>
        <div className="landing__grid landing__grid--4">
          {FEATURES.map((f) => (
            <div key={f.title} className="landing__card">
              <Icon>{f.icon}</Icon>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="landing__container landing__section landing__cta">
        <h2>Already on Strava?</h2>
        <p>Request your archive in your Strava account settings, then drop the .zip on the upload page. It takes a few minutes.</p>
        <Link className="btn btn--primary" to="/upload">Upload Strava export</Link>
      </section>
    </main>

    <footer className="landing__footer">
      <div className="landing__container">
        <p>Run Replay is an independent open source project and is not affiliated with or endorsed by Strava.</p>
        <p>
          Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors ·{" "}
          <a href="https://github.com/kevsommer/strava-procedural-heatmap" target="_blank" rel="noreferrer">Source code</a>
        </p>
      </div>
    </footer>
  </div>
);

export default Landing;
