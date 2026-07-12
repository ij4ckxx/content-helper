import { openDB } from "idb";
import type { Project } from "@/types/project";
import { projectSchema } from "@/schemas/project";

type StoredProjectImage = { key: string; projectId: string; imageId: string; blob: Blob; type: string; size: number };
const database = () => openDB("frameforge", 2, { upgrade(db) {
  if (!db.objectStoreNames.contains("projects")) db.createObjectStore("projects", { keyPath: "id" });
  if (!db.objectStoreNames.contains("images")) { const images = db.createObjectStore("images", { keyPath: "key" }); images.createIndex("by-project", "projectId"); }
} });

export async function listProjects() {
  const records = await (await database()).getAll("projects");
  return records.flatMap((record) => { const parsed = projectSchema.safeParse(record); return parsed.success ? [parsed.data] : []; }).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function saveProject(project: Project) {
  const valid = projectSchema.parse(project);
  await (await database()).put("projects", valid);
}

export async function saveProjectImage(projectId: string, imageId: string, blob: Blob) {
  const record: StoredProjectImage = { key: `${projectId}:${imageId}`, projectId, imageId, blob, type: blob.type, size: blob.size };
  await (await database()).put("images", record);
}

export async function getProjectImage(projectId: string, imageId: string) {
  const record = await (await database()).get("images", `${projectId}:${imageId}`) as StoredProjectImage | undefined;
  return record?.blob ?? null;
}

export async function deleteProjectImage(projectId: string, imageId: string) { await (await database()).delete("images", `${projectId}:${imageId}`); }

export async function deleteProject(id: string) {
  const db = await database(); const transaction = db.transaction(["projects", "images"], "readwrite");
  await transaction.objectStore("projects").delete(id);
  const imageKeys = await transaction.objectStore("images").index("by-project").getAllKeys(id);
  await Promise.all(imageKeys.map((key) => transaction.objectStore("images").delete(key)));
  await transaction.done;
}
