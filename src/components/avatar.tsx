import { initials } from "@/lib/format";

const COLORS = ["#1c86cc", "#0e8a96", "#6f7d1c", "#a86a00", "#c2185b", "#335c9a"];

function colorFor(name: string): string {
  let hash = 0;
  for (const char of name) hash = (hash + char.charCodeAt(0)) % COLORS.length;
  return COLORS[hash];
}

/** Photo when one is stored, otherwise initials on a steady colour. */
export function Avatar({
  name,
  photoUrl,
  size = "md",
}: {
  name: string;
  photoUrl?: string | null;
  size?: "sm" | "md" | "lg";
}) {
  const px = size === "lg" ? "h-16 w-16 text-xl" : size === "sm" ? "h-8 w-8 text-xs" : "h-11 w-11 text-sm";
  if (photoUrl) {
    return (
      // Plain img so any URL works without a remote-image allow list.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={photoUrl}
        alt=""
        className={`${px} shrink-0 rounded-full object-cover ring-1 ring-black/10`}
      />
    );
  }
  return (
    <span
      aria-hidden
      className={`${px} inline-flex shrink-0 items-center justify-center rounded-full font-extrabold text-white`}
      style={{ background: colorFor(name) }}
    >
      {initials(name)}
    </span>
  );
}
