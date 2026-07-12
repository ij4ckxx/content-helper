import { openDB } from "idb";
import type { Project } from "@/types/project";
import { projectSchema } from "@/schemas/project";

const database = () => openDB("frameforge", 1, { upgrade(db) { if (!db.objectStoreNames.contains("projects")) db.createObjectStore("projects", { keyPath: "id" }); } });

export async function listProjects() {
  const records = await (await database()).getAll("projects");
  return records.flatMap((record) => { const parsed = projectSchema.safeParse(record); return parsed.success ? [parsed.data] : []; }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function saveProject(project: Project) {
  const valid = projectSchema.parse(project);
  await (await database()).put("projects", valid);
}

export async function deleteProject(id: string) { await (await database()).delete("projects", id); }
