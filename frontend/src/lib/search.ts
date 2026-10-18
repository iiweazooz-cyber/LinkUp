// Search by the start of the name: "p" finds "Python Developers Meetup" and "data" finds
// "Data & AI Career Forum". Letters later in the name don't count, and upper and lower case are the same.
// Used by the event search and by the skills, interests and goals dropdowns.

/** True when the name starts with what was typed. An empty search matches everything. */
export function matchesSearch(name: string, query: string): boolean {
  return name.toLowerCase().startsWith(query.trim().toLowerCase());
}
