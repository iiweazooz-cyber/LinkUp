import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** "2026-11-17" -> "Tue, 17 Nov 2026" (no time-zone shifts). */
export function formatDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number);
  const weekday = days[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${weekday}, ${d} ${months[m - 1]} ${y}`;
}

export function monthShort(iso: string) {
  return months[Number(iso.slice(5, 7)) - 1];
}

export function dayOfMonth(iso: string) {
  return Number(iso.slice(8, 10));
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
