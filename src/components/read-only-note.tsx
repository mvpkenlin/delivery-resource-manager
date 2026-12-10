import { copy } from "@/lib/i18n";

export function ReadOnlyNote() {
  return (
    <p className="mb-4 rounded-xl border border-[#e4e7ea] bg-white px-4 py-3 text-sm font-semibold text-[#5c5c5c]">
      {copy.access.readOnly}
    </p>
  );
}
