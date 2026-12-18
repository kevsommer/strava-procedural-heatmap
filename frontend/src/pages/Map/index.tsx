import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthenticationProvider";
import axios from "axios";
import Player from "../../components/Player";
import Loading from "../../components/Loading";
import Notice from "../../components/Notice";
import { describeStravaError, fetchStravaActivities } from "../../data/strava";
import type { Activity } from "../../types";

const apiUrl = import.meta.env.VITE_API_URL;

const MESSAGES = [
  "Asking Strava for your runs…",
  "Digging through the archives…",
  "Counting kilometres…",
  "Untangling GPS squiggles…",
  "Almost at the finish line…",
];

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
      <Notice
        title="Couldn't load your runs"
        actions={<Link to="/upload">Upload your export instead</Link>}
      >
        <p>{error}</p>
        <p>Uploading your Strava export works without signing in.</p>
      </Notice>
    );
  if (activities && activities.length === 0)
    return (
      <Notice title="No runs with a route found">
        <p>Strava returned no runs that have a GPS route. Treadmill runs and manual entries can't be drawn on a map.</p>
      </Notice>
    );
  if (activities) return <Player activities={activities} />;
  return <Loading messages={MESSAGES} detail={loaded > 0 ? `${loaded} runs found so far` : undefined} />;
};

export default Map;
