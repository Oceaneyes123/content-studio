import { db } from "../src/server/db";
import { stageKeys } from "../src/domain/workflow";

const examples = [
  { id: "money-trap", name: "The Money Trap", color: "#EBC682", language: "English", niche: "Financial editorial documentary" },
  { id: "unwritten-stories", name: "Unwritten Stories", color: "#B9A6F2", language: "English", niche: "Fictional storytelling" },
  { id: "bakit-nga-ba", name: "Bakit Nga Ba", color: "#7DD8AD", language: "Tagalog", niche: "Educational explainers" },
  { id: "chessmate", name: "Chessmate", color: "#84C5EF", language: "English", niche: "Chess commentary and banter" },
  { id: "flow-explained", name: "Flow Explained", color: "#EFA694", language: "English", niche: "Technology, AI, and finance explainers" },
  { id: "dog-comedy", name: "Dog Comedy", color: "#F2A5CC", language: "English", niche: "Character-driven comedy skits" },
];

async function seed() {
  await db.$transaction(async (tx) => {
    const articleStages = stageKeys.filter((key) => key !== "RESEARCH");
    await tx.workflow.upsert({
      where: { id: "fiction" }, update: {},
      create: { id: "fiction", name: "Fiction", stages: { create: articleStages.map((key, position) => ({ key, position })) } },
    });
    for (const example of examples) {
      const platform = example.id === "dog-comedy" ? "Facebook" : "YouTube";
      await tx.channel.upsert({
        where: { id: example.id }, update: {},
        create: {
          ...example, accounts: { create: { platform } },
          workflowId: example.id === "unwritten-stories" ? "fiction" : undefined,
          defaultFormats: { connect: { id: ["bakit-nga-ba", "dog-comedy"].includes(example.id) ? "short" : "long" } },
        },
      });
    }
  });
}

seed().finally(() => db.$disconnect()).catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
