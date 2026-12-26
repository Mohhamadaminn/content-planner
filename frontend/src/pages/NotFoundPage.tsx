import { Link } from "react-router";
import { FullPageMessage } from "../components/FullPageMessage";

export default function NotFoundPage() {
  return (
    <FullPageMessage mood="confused" text="صفحه‌ای که دنبالش بودی پیدا نشد.">
      <Link to="/" className="button">
        بازگشت به خانه
      </Link>
    </FullPageMessage>
  );
}
