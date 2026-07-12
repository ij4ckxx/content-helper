export type SceneImage = { id: string; filename: string; duration: number | null };
export type Scene = { id: string; title: string; duration: number; dialogue: string; voiceover: string; notes: string; images: SceneImage[] };
export type Project = { id: string; schemaVersion: 1; name: string; description: string; createdAt: string; updatedAt: string; scenes: Scene[] };
