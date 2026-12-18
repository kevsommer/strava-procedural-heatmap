import { Link } from "react-router-dom";
import "./Landing.css";

// A few made-up routes that draw themselves in the background (same idea as the demo).
function makeRoutes(): string[] {
  let seed = 7;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const homes = [[430, 360], [560, 450], [700, 330], [820, 470], [330, 500]];
  return Array.from({ length: 16 }, (_, n) => {
    let [x, y] = homes[n % homes.length];
    let dir = Math.floor(rand() * 4);
    const steps = 22 + Math.floor(rand() * 26);
    const angle = 0.3;
    let d = `M${x.toFixed(0)} ${y.toFixed(0)}`;
    for (let i = 0; i < steps; i++) {
      if (i > 1 && rand() < 0.22) dir = (dir + (rand() < 0.5 ? 1 : 3)) % 4;
      const a = angle + (dir * Math.PI) / 2;
      x += Math.cos(a) * 26;
      y += Math.sin(a) * 26;
      d += ` L${x.toFixed(0)} ${y.toFixed(0)}`;
    }
    return d;
  });
}
const ROUTES = makeRoutes();

const STEPS = [
  { title: "Bring your runs", text: "Upload your Strava export, connect your account, or start with the demo. No sign-up here." },
  { title: "Press play", text: "Every run is drawn in the order you ran it. Routes you repeat glow brighter, so your favourite loops light up on their own." },
  { title: "Make it yours", text: "Slow it down, jump to any date, pick your colours and map style, then grab a screenshot." },
];

const FEATURES = [
  { icon: "⏱", title: "Time travel", text: "Drag the timeline or jump straight to a date. Your whole running history is one scrub away." },
  { icon: "⚡", title: "Your speed", text: "From a slow stroll through the years to a hundred runs a second. Space pauses, the arrow keys step." },
  { icon: "🎨", title: "Your look", text: "Dark, light or plain streets, any line colour, thin and sharp or thick and glowing." },
  { icon: "🔒", title: "Private by design", text: "Files stay in your browser. Nothing you upload is sent to a server or stored anywhere." },
];

const Landing = () => (
  <div className="landing">
    <header className="landing__hero">
      <svg className="landing__routes" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="landing-gradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffb347" />
            <stop offset="0.55" stopColor="#ff5a5f" />
            <stop offset="1" stopColor="#c64bff" />
          </linearGradient>
        </defs>
        {ROUTES.map((d, i) => (
          <path key={i} d={d} style={{ animationDelay: `${0.3 + i * 0.28}s` }} />
        ))}
      </svg>

      <nav className="landing__nav">
        <span className="landing__logo">Run Replay</span>
        <a href="https://github.com/kevsommer/strava-procedural-heatmap" target="_blank" rel="noreferrer">GitHub</a>
      </nav>

      <div className="landing__hero-text">
        <p className="landing__eyebrow">Your running history, replayed</p>
        <h1>
          Every run you've ever done,
          <br />
          <span>on one map.</span>
        </h1>
        <p className="landing__lead">
          Watch years of training draw themselves across your city, one route at a time. The paths you love glow brighter every time you
          run them again.
        </p>
        <div className="landing__actions">
          <Link className="landing__button landing__button--primary" to="/demo">▶ Watch the demo</Link>
          <Link className="landing__button" to="/upload">Upload my Strava export</Link>
        </div>
        <p className="landing__fine">Free. No account needed. Your data never leaves your browser.</p>
      </div>
    </header>

    <main>
      <section className="landing__section">
        <h2>How it works</h2>
        <ol className="landing__steps">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <span className="landing__step-number">{i + 1}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="landing__section">
        <h2>Made for watching</h2>
        <div className="landing__features">
          {FEATURES.map((f) => (
            <div key={f.title} className="landing__feature">
              <span aria-hidden="true">{f.icon}</span>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="landing__section landing__connect">
        <h2>Already on Strava?</h2>
        <p>
          The quickest way in is your Strava export: request it in your Strava account settings and drop the .zip on the upload page.
        </p>
        <p className="landing__note">
          Signing in with Strava directly is paused for now, because Strava is moving its API to subscribers only. It will work again as
          soon as the app is reactivated.
        </p>
        <Link className="landing__button" to="/code">Try signing in with Strava</Link>
      </section>
    </main>

    <footer className="landing__footer">
      <p>Run Replay is an independent open source project and is not affiliated with or endorsed by Strava.</p>
      <p>
        Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors ·{" "}
        <a href="https://github.com/kevsommer/strava-procedural-heatmap" target="_blank" rel="noreferrer">Source code</a>
      </p>
    </footer>
  </div>
);

export default Landing;
