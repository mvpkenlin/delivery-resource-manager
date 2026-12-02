/**
 * The active language. v1 is English only.
 *
 * Later, choose a catalog here (for example from a cookie or a `?lang=`
 * query) and return `zhHant` when Ken wants Traditional Chinese. Every
 * screen reads `copy`, so the components do not need to change.
 */

import { en, type Messages } from "@/lib/i18n/en";

export type { Messages };
export const copy: Messages = en;
