import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const monthsLong = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const daysLong = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** "2026-11-17" -> "Tuesday, 17 November 2026" (no time-zone shifts). */
export function formatDateLong(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  return `${daysLong[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${d} ${monthsLong[m - 1]} ${y}`;
}

/** "16:00" -> "4:00 PM" */
export function formatTime(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${suffix}`;
}

export function initials(firstName: string, lastName: string) {
  return (firstName[0] + lastName[0]).toUpperCase();
}

export function percent(score: number) {
  return Math.round(score * 100);
}
