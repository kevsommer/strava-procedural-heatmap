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
      <h1>Upload your Strava export</h1>
      <p>
        Your files stay in your browser and are never uploaded anywhere. Request your archive at Strava under
        Settings → My Account → <em>Download or Delete Your Account</em> → Get Started → Request Your Archive. It arrives by email as a
        .zip file.
      </p>

      <div
        className={`c-upload__drop${dragging ? " c-upload__drop--active" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); load([...e.dataTransfer.files]); }}
      >
        {progress ? (
          <p>Reading runs… {progress[0]} of {progress[1]}</p>
        ) : (
          <>
            <p>Drop the .zip here, or</p>
            <button onClick={() => input.current?.click()}>Choose files</button>
            <small>You can also pick loose .gpx, .tcx or .fit files (also as .gz).</small>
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
      <Link to="/">Back</Link>
    </div>
  );
};

export default Upload;
