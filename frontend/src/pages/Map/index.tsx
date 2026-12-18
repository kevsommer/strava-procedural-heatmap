import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthenticationProvider";
import axios from "axios";
import ProceduralMap from "./components/ProceduralMap";
import Loading from "../../components/Loading";

const apiUrl = import.meta.env.VITE_API_URL;

const Map = () => {
  const { authToken, setAuthToken, setExpiresAt } = useAuth();
  const [ready, setReady] = useState(false);
  const [activities, setActivities] = useState<any[]>([]);

  useEffect(() => {
    if (!authToken) {
      axios
        .get(`${apiUrl}`)
        .then((res) => window.location.replace(res.data.url));
    }
  }, [authToken, setAuthToken, setExpiresAt]);

  const getActivities = ({ page }: { page: number }) => {
    let fetchedActivities: any[] = [];

    const fetchActivitiesPage = (page: number) => {
      axios
        .get("https://www.strava.com/api/v3/athlete/activities", {
          headers: { Authorization: `Bearer ${authToken}` },
          params: {
            per_page: 200,
            page: page,
          },
        })
        .then((res) => {
          if (res.status === 200) {
            fetchedActivities = [...res.data.reverse(), ...fetchedActivities];

            if (res.data.length === 200) {
              fetchActivitiesPage(page + 1);
            } else {
              setActivities(fetchedActivities);
              setReady(true);
            }
          }
        })
        .catch((error) => {
          console.error("Error fetching activities:", error);
        });
    };

    fetchActivitiesPage(page);
  };

  useEffect(() => {
    if (authToken) {
      getActivities({ page: 1 });
    }
  }, [authToken]);

  if (ready) return <ProceduralMap activities={activities} />;
  return <Loading />;
};

export default Map;
