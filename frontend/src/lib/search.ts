// Search anywhere in the name: "ai" finds "Data & AI Career Forum" and "summit" finds
// "HealthTech Innovation Summit". Upper and lower case are the same.
// Used by the event search and by the skills, interests and goals dropdowns.

/** True when the name contains what was typed. An empty search matches everything. */
export function matchesSearch(name: string, query: string): boolean {
  return name.toLowerCase().includes(query.trim().toLowerCase());
}
