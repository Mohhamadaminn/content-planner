import { Avatar } from "../components/Avatar";
import { firstName, formatNumber } from "../lib/format";
import type { WeekPlan } from "../lib/dashboard";
import type { Resource } from "./useResource";

function summary(plan: Resource<WeekPlan>, review: Resource<number>): string {
  if (plan.status === "ready" && review.status === "ready") {
    return `این هفته ${formatNumber(plan.data.planned)} محتوا برای انتشار برنامه‌ریزی شده و ${formatNumber(review.data)} ایده منتظر بررسی هستن.`;
  }
  if (plan.status === "error" || review.status === "error") {
    return "خلاصه‌ی این هفته در دسترس نیست.";
  }
  return "در حال بارگذاری خلاصه‌ی این هفته…";
}

export function GreetingCard({
  name,
  plan,
  reviewIdeas,
}: {
  name: string;
  plan: Resource<WeekPlan>;
  reviewIdeas: Resource<number>;
}) {
  const first = firstName(name);

  return (
    <section className="greeting" aria-label="خلاصه‌ی هفته">
      <div>
        <h2>{first ? `سلام، ${first}` : "سلام"}</h2>
        <p>{summary(plan, reviewIdeas)}</p>
        <div className="greeting-actions">
          <button type="button" className="button button-dark" disabled title="به‌زودی">
            رفتن به برد
          </button>
          {plan.status === "ready" && (
            <span className="pill">{formatNumber(plan.data.untilWeekEnd)} انتشار تا آخر هفته</span>
          )}
        </div>
      </div>
      <Avatar name={name} size="md" />
    </section>
  );
}
