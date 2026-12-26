import working from "../assets/illustrations/working.svg";
import thinking from "../assets/illustrations/thinking.svg";
import confused from "../assets/illustrations/error.svg";
import happy from "../assets/illustrations/success.svg";
import "./illustration.css";

const SOURCES = { working, thinking, confused, happy };

export type Mood = keyof typeof SOURCES;

/** A decorative character. The text next to it carries the meaning. */
export function Illustration({ mood }: { mood: Mood }) {
  return <img className={`art art-${mood}`} src={SOURCES[mood]} alt="" />;
}
