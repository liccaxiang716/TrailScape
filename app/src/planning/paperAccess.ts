/** Dated NPS construction notice. Printed text carries its own date range offline. */
export const constructionSource = "https://www.nps.gov/jotr/learn/news/20261130trailclosures.htm";

export function paperAccess(walk: string, now = Date.now()) {
  if (now < Date.parse("2026-11-30T00:00:00-08:00")) return;
  if (walk === "joshua" && now < Date.parse("2027-04-30T00:00:00-07:00")) {
    return "Nov 30, 2026–Apr 29, 2027 · Full loop closed. Reach the dam on the right-hand trail and retrace your steps.";
  }
  if (walk === "joshua-skull-rock" && now < Date.parse("2027-03-12T00:00:00-08:00")) {
    return "Nov 30, 2026–Mar 11, 2027 · Partial closure toward Jumbo Rocks Campground. Follow posted signs for the weekend detour.";
  }
}
