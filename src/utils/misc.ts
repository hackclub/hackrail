import { eq, sql } from "drizzle-orm";
import { db } from "../db";
import { projects } from "../db/schema";

export async function GetProjectsForUser(slackId: string) {
  return db
    .select()
    .from(projects)
    .where(eq(projects.authorSlackId, slackId))
    .all();
}

export async function GetShippedProjects() {
  return db
    .select({
      id: projects.id,
      authorSlackId: projects.authorSlackId,
      hoursSpent: projects.overrideHoursSpent,
      projectName: projects.projectName,
      projectScreenshot: projects.projectScreenshot,
      projectCodeUrl: projects.projectCodeUrl,
      projectPlayableUrl: projects.projectPlayableUrl,
      projectDescription: projects.projectDescription,
    })
    .from(projects)
    .where(eq(projects.approved, true))
    .all();
}

export type GalleryProject = Awaited<
  ReturnType<typeof GetShippedProjects>
>[number];
