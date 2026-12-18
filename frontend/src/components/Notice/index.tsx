import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import "./Notice.css";

const Notice = ({ title, children, actions }: { title: string; children?: ReactNode; actions?: ReactNode }) => (
  <div className="c-notice">
    <div className="c-notice__box">
      <h1>{title}</h1>
      {children && <div className="c-notice__text">{children}</div>}
      <div className="c-notice__actions">
        {actions}
        <Link to="/">Back to start</Link>
      </div>
    </div>
  </div>
);

export default Notice;
