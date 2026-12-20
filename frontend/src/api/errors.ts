export class ApiError extends Error {
  readonly status: number;
  readonly body: unknown;

  /** status 0 means the request never reached the server. */
  constructor(status: number, body: unknown, message?: string) {
    super(message ?? `API error ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

export type FieldErrors = Record<string, string>;

const KNOWN_MESSAGES: Record<string, string> = {
  "A user with this email already exists.": "این ایمیل قبلا ثبت شده است.",
  "Enter a valid email address.": "ایمیل واردشده معتبر نیست.",
  "This field is required.": "این فیلد الزامی است.",
  "This field may not be blank.": "این فیلد نمی‌تواند خالی باشد.",
};

function translate(message: string): string {
  return KNOWN_MESSAGES[message] ?? message;
}

/** Field level messages from a DRF 400 body: { field: ["message", ...] }. */
export function fieldErrors(error: unknown): FieldErrors {
  if (!(error instanceof ApiError) || error.status !== 400) return {};
  const body = error.body;
  if (typeof body !== "object" || body === null || Array.isArray(body)) return {};

  const result: FieldErrors = {};
  for (const [field, value] of Object.entries(body)) {
    if (Array.isArray(value) && typeof value[0] === "string") {
      result[field] = translate(value[0]);
    }
  }
  return result;
}

/** A single user-facing Persian message for errors that are not tied to a field. */
export function describeError(error: unknown, context: "login" | "register" | "generic" = "generic"): string {
  if (!(error instanceof ApiError)) return "مشکلی پیش آمد. دوباره تلاش کن.";
  if (error.status === 0) return "ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کن.";
  if (error.status === 429) return "تعداد تلاش‌ها زیاد است. کمی بعد دوباره امتحان کن.";
  if (error.status === 401 && context === "login") return "ایمیل یا رمز عبور درست نیست.";
  if (error.status >= 500) return "مشکلی در سرور پیش آمد. دوباره تلاش کن.";
  if (error.status === 400 && context === "register") return "اطلاعات واردشده را بررسی کن.";
  return "مشکلی پیش آمد. دوباره تلاش کن.";
}
