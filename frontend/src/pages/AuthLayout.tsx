import type { ReactNode } from "react";
import manArt from "../assets/illustrations/board-header.svg";
import womanArt from "../assets/illustrations/categories-header.svg";
import "../components/scenes.css";

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <main className="center-page">
      <div className="auth-card">
        <div className="brand">
          <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
            <rect width="44" height="44" rx="14" fill="var(--color-accent)" />
            <path
              d="M13 27l5-10 5 7 3-4 5 7"
              fill="none"
              stroke="var(--color-on-accent)"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>نام برنامه</span>
        </div>
        <h1>{title}</h1>
        <p className="auth-subtitle">{subtitle}</p>
        {children}
      </div>
      <div className="auth-art" aria-hidden="true">
        <img src={manArt} alt="" />
        <img src={womanArt} alt="" />
      </div>
    </main>
  );
}
