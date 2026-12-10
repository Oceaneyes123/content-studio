import { notFound } from "next/navigation";
import { ActionLink, Empty, Heading } from "@/components/ui";

const resources = {
  approvals: ["Approvals", "P1", "Review and approve specific artifact versions. Track pending manual stage reviews in the meantime.", "/productions?attention=yes", "Review pending work"],
  calendar: ["Publishing Calendar", "P5", "See your publishing schedule by week or month. You can already set a target date in each production.", "/productions", "Open productions"],
  skills: ["Skills Library", "P1", "Manage filesystem-backed skills and write versioned scripts. Existing skills live in the workspace skill catalog.", "/channels", "Open channel profiles"],
  voice: ["Voice Studio", "P2", "Manage reference voices, narration versions and measured word timing.", "/", "Return to overview"],
  assets: ["Asset Library", "P5", "Browse shared media assets and their references.", "/", "Return to overview"],
  jobs: ["Job Queue", "P4", "Run approved jobs, see live logs, and retry or cancel work. Manual stage states are visible in each production.", "/productions", "Open productions"],
} as const;

export default async function ResourcePage({ params }: { params: Promise<{ feature: string }> }) {
  const { feature } = await params;
  if (!Object.hasOwn(resources, feature)) notFound();
  const [title, phase, detail, href, action] = resources[feature as keyof typeof resources];
  return <><Heading title={title} /><Empty title={`Available in ${phase}`} detail={detail} action={<ActionLink href={href}>{action}</ActionLink>} /></>;
}
