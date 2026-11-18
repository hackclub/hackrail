import { eq } from "drizzle-orm";
import { db } from "../db";
import { projects, type Project } from "../db/schema";

export async function GetProjectFromId(id: string): Promise<Project | null> {
  // strict: parseInt("1e1") is 1 but Number("1e1") is 10, so loose parsing let
  // callers check ownership of one project and then write to another
  if (!/^\d+$/.test(String(id))) return null;
  const numericId = Number(id);
  if (!Number.isSafeInteger(numericId)) return null;

  const result = db
    .select()
    .from(projects)
    .where(eq(projects.id, numericId))
    .get();

  return result ?? null;
}

export type ProjectStatus = "approved" | "rejected" | "in review" | "unshipped";

export function GetProjectStatus(project: Project): ProjectStatus {
  if (project.approved) return "approved";
  if (project.rejected) return "rejected";
  if (project.shipped) return "in review";
  return "unshipped";
}

// nice urls
export function SafeUrl(url: string): string | null {
  return /^https?:\/\//i.test(url) ? url : null;
}

// the one we use as a placeholder
export const DEFAULT_SCREENSHOT =
  "https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/Den_Haag_Hollands_Spoor.jpg/3840px-Den_Haag_Hollands_Spoor.jpg";
