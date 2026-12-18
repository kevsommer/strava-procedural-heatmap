import { Link as RouterLink } from "react-router-dom";
import './Landing.css';

const Landing = () => {
  return (
    <div className="c-landing-page">
      <h1>Strava Heatmap Generator</h1>
      <p>
        This page can be used to generate a procedurally rendered heatmap from your Strava activities.
      </p>
      <div className="c-landing-page__actions">
        <RouterLink to="/code">
          <button className="c-landing-page__button">Connect with Strava</button>
        </RouterLink>
        <RouterLink to="/upload">
          <button className="c-landing-page__button c-landing-page__button--secondary">Upload Strava export</button>
        </RouterLink>
        <RouterLink to="/demo">
          <button className="c-landing-page__button c-landing-page__button--secondary">Try the demo</button>
        </RouterLink>
      </div>
    </div>
  );
};

export default Landing;
