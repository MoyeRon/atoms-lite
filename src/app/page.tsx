import { listProjectSummaries } from "@/lib/db";
import { HomeClient } from "@/components/home-client";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const projects = await listProjectSummaries();
  return <HomeClient initialProjects={projects} />;
}
