import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import "./prepare-fold.css";

export default function PrepareFold({title, hint, icon, children}: {
  title: string; hint: string; icon: ReactNode; children: ReactNode;
}) {
  return <details className="prepare-fold">
    <summary>
      <span className="prepare-fold-icon" aria-hidden="true">{icon}</span>
      <span className="prepare-fold-caption"><strong>{title}</strong>{hint && <small>{hint}</small>}</span>
      <ChevronDown size={17} aria-hidden="true" className="prepare-fold-chevron"/>
    </summary>
    <div className="prepare-fold-content">{children}</div>
  </details>;
}
