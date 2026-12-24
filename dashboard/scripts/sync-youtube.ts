import { loadEnvConfig } from "@next/env";

async function main() {
  loadEnvConfig(process.cwd());
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && !["--scheduled", "--database-path"].includes(args[0]))) {
    console.error("Usage: npm run analytics:sync -- [--scheduled]");
    return 2;
  }
  if (args[0] === "--database-path") {
    const { databasePath } = await import("../src/server/database-path");
    console.log(databasePath);
    return 0;
  }
  const [{ analytics, requireConfig }, { db }, { messages, noticeFor }] = await Promise.all([
    import("../src/server/analytics/runtime"), import("../src/server/db"), import("../src/server/analytics/google"),
  ]);
  const scheduled = args[0] === "--scheduled";
  try {
    if (scheduled && !(await analytics.connection())) {
      console.log("YouTube is disconnected. Connect it in Analytics to resume scheduled refreshes.");
      return 0;
    }
    const result = await analytics.sync(requireConfig(), {}, new Date(), scheduled ? "SCHEDULED" : "MANUAL");
    console.log(messages[result]);
    return 0;
  } catch (error) {
    const notice = noticeFor(error);
    if (scheduled && ["syncBusy", "expired", "quota", "staleConnection"].includes(notice)) {
      console.log(messages[notice]);
      return 0;
    }
    console.error(messages[notice]);
    return 1;
  } finally {
    await db.$disconnect();
  }
}

main().then((code) => { process.exitCode = code; }).catch(() => {
  console.error("Could not start YouTube Analytics. Check the dashboard configuration and database path.");
  process.exitCode = 1;
});
