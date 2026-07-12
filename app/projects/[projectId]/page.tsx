import { ProjectsWorkspace } from "@/features/projects/projects-workspace";
export default async function ProjectPage({params}:{params:Promise<{projectId:string}>}){const {projectId}=await params;return <ProjectsWorkspace initialProjectId={projectId}/>;}
