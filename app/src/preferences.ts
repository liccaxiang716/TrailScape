export const themes = [
  "Nature & Wildlife",
  "Scenic Views",
  "Geology",
  "Local Stories",
  "Waterfalls",
  "Photography",
  "Birdsong",
  "Plants & Trees",
];
export const routeShapes = ["any-shape", "loop", "out-and-back"] as const;
export const stopStyles = ["quick-pauses", "balanced", "linger"] as const;
export type RouteShape = (typeof routeShapes)[number];
export type StopStyle = (typeof stopStyles)[number];

export type Preferences = {
  difficulty: string;
  duration: string;
  theme: string;
  interests?: string[];
  acceptedSubstitution?: boolean;
  tailored?: boolean;
  maxMinutes?: number;
  maxMiles?: number;
  mustSee?: string[];
  routeShape?: RouteShape;
  stopStyle?: StopStyle;
};

export const undecidedEffort = "No preference";
export const walkingEfforts = [
  {
    rating: "Easy",
    label: "Mostly level ground",
    example: "A park walk with a short rise.",
  },
  {
    rating: "Moderate",
    label: "Some hills",
    example: "A hilly neighborhood walk, slower uphill.",
  },
  {
    rating: "Challenging",
    label: "A sustained climb",
    example: "A long uphill walk with rest breaks.",
  },
  {
    rating: undecidedEffort,
    label: "I’m not sure yet",
    example: "Use my time and interests.",
  },
];

export const defaultPreferences: Preferences = {
  difficulty: undecidedEffort,
  duration: "1–2 hours",
  theme: "Nature & Wildlife",
};

export function hasRouteConstraints(preferences: Preferences) {
  return Boolean(preferences.maxMinutes || preferences.maxMiles || preferences.mustSee?.length ||
    (preferences.routeShape && preferences.routeShape !== "any-shape"));
}

export function chosenInterests(preferences: Preferences): string[] {
  const values = [preferences.theme, ...(preferences.interests ?? [])];
  const selected = [
    ...new Set(values.filter((value) => themes.includes(value))),
  ];
  return selected.length ? selected.slice(0, 3) : [themes[0]];
}

export function toggleInterest(
  preferences: Preferences,
  interest: string,
): Preferences {
  const current = chosenInterests(preferences);
  if (!themes.includes(interest)) return preferences;
  const selected = current.includes(interest)
    ? current.filter((value) => value !== interest)
    : [...current, interest];
  if (!selected.length || selected.length > 3) return preferences;
  return {
    ...preferences,
    theme: selected[0],
    interests: selected,
    acceptedSubstitution: undefined,
  };
}
