import type { Project, User } from "../db/schema";
import { GetShipBlockers } from "./eligibility";
import { GetProjectStatus } from "./projects";

export const HACKATIME_SETUP_URL = "https://hackatime.hackclub.com/setup";
export const HACKCLUB_ACCOUNT_URL = "https://auth.hackclub.com/identity/edit";

// hours on one project before we nudge people to ship
export const FIRST_GOAL_HOURS = 1;

export type OnboardingStep = {
  id: string;
  title: string;
  description: string;
  done: boolean;
  action?: { label: string; href: string; external?: boolean };
  secondaryAction?: { label: string; href: string };
  details?: string[];
};

export function GetOnboardingSteps(opts: {
  user: User;
  projects: Project[];
  projectSeconds: Map<number, number>;
}): OnboardingStep[] {
  const { user, projects, projectSeconds } = opts;

  const statuses = projects.map((p) => GetProjectStatus(p));
  const blockers = GetShipBlockers(user);

  // the project with the most time is the one we point people at
  const topProject = [...projects].sort(
    (a, b) => (projectSeconds.get(b.id) ?? 0) - (projectSeconds.get(a.id) ?? 0),
  )[0];
  const topSeconds = topProject ? (projectSeconds.get(topProject.id) ?? 0) : 0;
  const unshippedReady = projects.find(
    (p) =>
      GetProjectStatus(p) === "unshipped" &&
      (projectSeconds.get(p.id) ?? 0) >= FIRST_GOAL_HOURS * 3600,
  );

  return [
    {
      id: "link",
      title: "link hackatime",
      description: "we use it to count your hours.",
      done: user.hackatimeLinked,
      action: { label: "link hackatime", href: "/station/link" },
    },
    {
      id: "project",
      title: "create a project",
      description: "tell us what you're building.",
      done: projects.length > 0,
      action: { label: "create a project", href: "/station/projects/create" },
    },
    {
      id: "verify",
      title: "verify your account",
      description:
        "you need a verified hack club account and an address to ship.",
      done: blockers.length === 0,
      details: blockers,
      action: {
        label: "open hack club account",
        href: HACKCLUB_ACCOUNT_URL,
        external: true,
      },
      secondaryAction: { label: "done? refresh", href: "/login?refresh" },
    },
    {
      id: "hours",
      title: `code ${FIRST_GOAL_HOURS}h`,
      description: "lock in!",
      done:
        topSeconds >= FIRST_GOAL_HOURS * 3600 ||
        statuses.some((s) => s !== "unshipped"),
      action: topProject
        ? {
            label: "open your project",
            href: `/station/project/${topProject.id}`,
          }
        : undefined,
    },
    {
      id: "ship",
      title: "ship it",
      description: "polish the last details, add a readme and ship it!",
      done: statuses.some((s) => s !== "unshipped"),
      action: unshippedReady
        ? {
            label: `ship ${unshippedReady.projectName}`,
            href: `/station/project/${unshippedReady.id}/ship`,
          }
        : undefined,
    },
    {
      id: "approved",
      title: "get approved",
      description:
        "once your project gets approved, your tracks balance should get updated!",
      done: statuses.includes("approved"),
      action: { label: "see what you can buy :0", href: "/station/shop" },
    },
  ];
}
