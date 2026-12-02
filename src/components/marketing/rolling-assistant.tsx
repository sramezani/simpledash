import { cn } from "@/lib/utils";

/**
 * The names that roll. `.ai-names` and `.ai-center` in globals.css have one stop per name, so
 * change them together. Only assistants that can add our link today (docs/SPEC.md section 32).
 */
const assistants = ["Claude", "ChatGPT", "Gemini", "Perplexity", "Cursor"];

const drawn = "before:content-[attr(data-name)]";

/**
 * An assistant's name in a heading, rolling through the assistants in CSS (it pauses under the
 * pointer). Put it in a flex row with `leading-[1.2]`. Screen readers and search engines read
 * one sentence with all the names, so the rolling ones are CSS content, not text; with reduced
 * motion it reads "your AI" and stays still. It is always as wide as the longest name, so
 * nothing around it moves.
 */
export function RollingAssistant() {
  return (
    <>
      <span className="sr-only">
        {new Intl.ListFormat("en-GB", { type: "disjunction" }).format(assistants)}
      </span>
      <span
        aria-hidden="true"
        data-name="your AI"
        className={cn("hidden text-primary motion-reduce:inline", drawn)}
      />
      <span
        aria-hidden="true"
        className="h-[1.2em] overflow-y-clip text-primary motion-reduce:hidden"
      >
        <span className="ai-names flex flex-col">
          {/* The first name again at the end, so the roll starts over without a jump. */}
          {[...assistants, assistants[0]].map((name, i) => (
            <span key={i} data-name={name} className={drawn} />
          ))}
        </span>
      </span>
    </>
  );
}
