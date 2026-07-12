import type { Metadata } from "next";
import { BatchWorkspace } from "@/features/batch/batch-workspace";
export const metadata: Metadata={title:"Batch processor"};
export default function BatchPage(){return <BatchWorkspace/>;}
