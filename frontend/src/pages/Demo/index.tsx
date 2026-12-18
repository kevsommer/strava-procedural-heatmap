import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import Player from "../../components/Player";
import { makeDemoActivities } from "../../data/demo";

const Demo = () => {
  const navigate = useNavigate();
  const activities = useMemo(makeDemoActivities, []);
  return <Player activities={activities} onExit={() => navigate("/")} />;
};

export default Demo;
