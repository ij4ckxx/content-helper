import { describe, expect, it } from "vitest";
import { projectSchema } from "@/schemas/project";
const project={id:"p1",schemaVersion:1 as const,name:"Video",description:"",createdAt:"2026-01-01T00:00:00.000Z",updatedAt:"2026-01-01T00:00:00.000Z",scenes:[{id:"s1",title:"Opening",duration:5,dialogue:"",voiceover:"",notes:"",images:[{id:"i1",filename:"shot.png"}]}]};
describe("projectSchema",()=>{it("accepts valid version 1 data",()=>expect(projectSchema.safeParse(project).success).toBe(true));it("rejects duplicate IDs",()=>expect(projectSchema.safeParse({...project,scenes:[{...project.scenes[0],id:"p1"}]}).success).toBe(false));it("rejects unsupported versions",()=>expect(projectSchema.safeParse({...project,schemaVersion:2}).success).toBe(false));});
