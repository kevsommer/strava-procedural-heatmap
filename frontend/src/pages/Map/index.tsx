import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthenticationProvider";
import axios from "axios";
import Player from "../../components/Player";
import Loading from "../../components/Loading";
import { describeStravaError, fetchStravaActivities } from "../../data/strava";
import type { Activity } from "../../types";

const apiUrl = import.meta.env.VITE_API_URL;

const Map = () => {
  const { authToken } = useAuth();
  const [activities, setActivities] = useState<Activity[] | null>(null);
  const [loaded, setLoaded] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authToken) {
      axios.get(`${apiUrl}`).then((res) => window.location.replace(res.data.url));
      return;
    }
    let cancelled = false;
    fetchStravaActivities(authToken, (n) => !cancelled && setLoaded(n))
      .then((list) => !cancelled && setActivities(list))
      .catch((err) => !cancelled && setError(describeStravaError(err)));
    return () => {
      cancelled = true;
    };
  }, [authToken]);

  if (error)
    return (
      <div className="c-landing-page">
        <h2>Couldn't load your activities</h2>
        <p>{error}</p>
        <Link to="/">Back</Link>
      </div>
    );
  if (activities && activities.length === 0)
    return (
      <div className="c-landing-page">
        <h2>No runs with a route found</h2>
        <Link to="/">Back</Link>
      </div>
    );
  if (activities) return <Player activities={activities} />;
  return (
    <>
      <Loading />
      {loaded > 0 && <p style={{ position: "fixed", bottom: "2rem", width: "100%", textAlign: "center" }}>{loaded} runs loaded…</p>}
    </>
  );
};

export default Map;
