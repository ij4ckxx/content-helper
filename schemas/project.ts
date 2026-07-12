import { z } from "zod";

export const projectSchema = z.object({
  id: z.string().min(1),
  schemaVersion: z.literal(1),
  name: z.string().trim().min(1).max(100),
  description: z.string().max(500),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  scenes: z.array(z.object({
    id: z.string().min(1), title: z.string().min(1), duration: z.number().min(0),
    dialogue: z.string(), voiceover: z.string(), notes: z.string(),
    images: z.array(z.object({ id: z.string().min(1), filename: z.string().min(1), duration: z.number().positive().nullable().default(null) })),
  })),
}).superRefine((project, context) => {
  const ids = [project.id, ...project.scenes.flatMap((scene) => [scene.id, ...scene.images.map((image) => image.id)])];
  if (new Set(ids).size !== ids.length) context.addIssue({ code: "custom", message: "The project contains duplicate IDs." });
});
