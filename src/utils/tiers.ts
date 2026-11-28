// single source for tier info: tiers page, home panel and payouts
export type Tier = {
  tier: number;
  name: string;
  rate: number; // tracks per hour
  description: string;
  short: string; // admin payout picker
};

export const TIERS: Tier[] = [
  {
    tier: 3,
    name: "getting started",
    short: "simple, no open data",
    rate: 8,
    description:
      "A simple project that doesn't make use of public transport open data.",
  },
  {
    tier: 2,
    name: "solid",
    short: "open data OR polished",
    rate: 10,
    description:
      "A project that makes use of public transport open data OR any polished project!",
  },
  {
    tier: 1,
    name: "exceptional",
    short: "open data & polished, or very unique",
    rate: 12,
    description:
      "A project that makes use of public transport open data and is polished, or a project that is very unique and creative!",
  },
];
