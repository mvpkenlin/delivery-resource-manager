import { copy } from "@/lib/i18n";

const KNOWN = new Set(Object.keys(copy.errors));

/** `?error=bad_dates` in the address becomes the matching sentence. */
export function FormNotice({ code }: { code?: string }) {
  if (!code || !KNOWN.has(code)) return null;
  const message = copy.errors[code as keyof typeof copy.errors];
  return (
    <p
      role="alert"
      className="mb-4 rounded-xl border border-[#f71e76]/30 bg-[#fff0f6] px-4 py-3 text-sm font-semibold text-[#9d1248]"
    >
      {message}
    </p>
  );
}
