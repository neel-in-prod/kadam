import type { Lang } from "@/lib/types";
import { languageNames } from "@/messages";

/** Labelled in every language, so it can be found by someone who can't read the current one. */
export function LanguagePicker({ lang, onChange }: { lang: Lang; onChange: (lang: Lang) => void }) {
  return (
    <>
      <label htmlFor="language">Language · भाषा · ಭಾಷೆ · ભાષા</label>
      <select id="language" value={lang} onChange={(e) => onChange(e.target.value as Lang)}>
        {Object.entries(languageNames).map(([code, label]) => (
          <option key={code} value={code} lang={code}>
            {label}
          </option>
        ))}
      </select>
    </>
  );
}
