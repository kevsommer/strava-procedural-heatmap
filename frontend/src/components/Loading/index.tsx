import { useEffect, useState } from "react";
import "./Loading.css";

const DEFAULT_MESSAGES = [
  "Lacing up…",
  "Counting kilometres…",
  "Untangling GPS squiggles…",
  "Warming up the map…",
  "Finding your favourite loops…",
  "Almost at the finish line…",
];

const Loading = ({ messages = DEFAULT_MESSAGES, detail }: { messages?: string[]; detail?: string }) => {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => (i + 1) % messages.length), 2200);
    return () => clearInterval(timer);
  }, [messages.length]);

  return (
    <div className="c-loading">
      <div className="c-loading__spinner" />
      <p className="c-loading__message">{messages[index]}</p>
      {detail && <p className="c-loading__detail">{detail}</p>}
    </div>
  );
};

export default Loading;
