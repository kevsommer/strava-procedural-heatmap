import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Player from "../../components/Player";
import { importFiles } from "../../data/upload";
import type { Activity } from "../../types";
import "./Upload.css";

const Upload = () => {
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const [activities, setActivities] = useState<Activity[] | null>(null);
  const [progress, setProgress] = useState<[number, number] | null>(null);
  const [message, setMessage] = useState("");
  const [dragging, setDragging] = useState(false);

  const load = async (files: File[]) => {
    if (files.length === 0) return;
    setMessage("");
    setProgress([0, 1]);
    try {
      const result = await importFiles(files, (done, total) => setProgress([done, total]));
      if (result.activities.length === 0) {
        setMessage("No runs with GPS data found in these files.");
      } else {
        if (result.skipped) console.warn(`${result.skipped} files could not be read`);
        setActivities(result.activities);
      }
    } catch (err) {
      setMessage(`Could not read the files: ${err instanceof Error ? err.message : err}`);
    }
    setProgress(null);
  };

  if (activities) return <Player activities={activities} onExit={() => navigate("/")} />;

  return (
    <div className="c-upload">
      <h1>Bring your runs</h1>
      <p className="c-upload__lead">Drop in your Strava export and watch every run draw itself. Everything is read right here in your browser,
        so nothing is uploaded anywhere.</p>
      <ol className="c-upload__how">
        <li>In Strava open <strong>Settings → My Account → Download or Delete Your Account</strong>.</li>
        <li>Choose <strong>Get Started</strong>, then <strong>Request Your Archive</strong>.</li>
        <li>Strava emails you a .zip. Drop it below. Large archives can take a moment to read.</li>
      </ol>

      <div
        className={`c-upload__drop${dragging ? " c-upload__drop--active" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); load([...e.dataTransfer.files]); }}
      >
        {progress ? (
          <p>Reading your runs… {progress[0]} of {progress[1]}</p>
        ) : (
          <>
            <p>Drop your .zip here, or</p>
            <button onClick={() => input.current?.click()}>Choose files</button>
            <small>Loose .gpx, .tcx and .fit files work too (also as .gz).</small>
          </>
        )}
        <input
          ref={input}
          type="file"
          hidden
          multiple
          accept=".zip,.gpx,.tcx,.fit,.gz,.csv"
          onChange={(e) => load([...(e.target.files ?? [])])}
        />
      </div>

      {message && <p className="c-upload__error">{message}</p>}
      <Link to="/">Back to start</Link>
    </div>
  );
};

export default Upload;
