// Search the way most search boxes work: every word you type has to be the start of a word in the
// text. "ai" finds "Data & AI Career Forum" and "py" finds "Python", but "a" no longer finds the "a"
// inside "Data". Used by the event search and by the skills, interests and goals dropdowns.

const notLetterOrDigit = /[^\p{L}\p{N}]+/u;
const joinedWord = /(?<=\p{Ll})(?=\p{Lu})/u; // the point between "Health" and "Tech" in "HealthTech"

/** The words typed: "Data & AI" -> ["data", "ai"]. */
function terms(text: string): string[] {
  return text.toLowerCase().split(notLetterOrDigit).filter(Boolean);
}

/** The words of a text. A joined word also counts by its parts:
 *  "HealthTech Summit" -> ["healthtech", "health", "tech", "summit"]. */
function words(text: string): string[] {
  return text
    .split(notLetterOrDigit)
    .filter(Boolean)
    .flatMap((w) => [w, ...w.split(joinedWord)])
    .map((w) => w.toLowerCase());
}

/** True when every word typed is the start of a word in one of the texts. An empty search matches everything. */
export function matchesSearch(query: string, ...texts: string[]): boolean {
  const all = texts.flatMap(words);
  return terms(query).every((t) => all.some((w) => w.startsWith(t)));
}

/** The items that match. Items whose name starts with the search come first; otherwise the list keeps its order.
 *  `also` is one more text to search, such as an event's place. */
export function searchList<T>(items: T[], query: string, name: (item: T) => string, also?: (item: T) => string): T[] {
  const typed = terms(query).join(" ");
  const nameStarts = (item: T) => terms(name(item)).join(" ").startsWith(typed);
  return items
    .filter((item) => matchesSearch(query, name(item), also ? also(item) : ""))
    .sort((a, b) => Number(nameStarts(b)) - Number(nameStarts(a)));
}
