export function analyticsReportFixture(url, reportedDays = [url.searchParams.get("endDate")], overrides = {}) {
  const params = url.searchParams;
  const dimensions = params.get("dimensions")?.split(",") ?? [];
  const metrics = params.get("metrics").split(",");
  const dates = dimensions.includes("day") ? reportedDays.filter((day) => day >= params.get("startDate") && day <= params.get("endDate")) : [null];
  const videos = dimensions.includes("video") ? params.get("filters").slice("video==".length).split(",") : [null];
  const channelValues = {
    views: 87, estimatedMinutesWatched: 48, averageViewDuration: dimensions.includes("day") ? 13.5 : 29.3,
    subscribersGained: 2, subscribersLost: 0, averageViewPercentage: 71.5,
  };
  const rows = dates.flatMap((day) => videos.map((video) => {
    const values = {
      day, video, creatorContentType: video === "second" ? "shorts" : "videoOnDemand",
      insightTrafficSourceType: "SUBSCRIBER", ageGroup: "age25-34", gender: "female", viewerPercentage: 100, ...channelValues, ...overrides,
    };
    return [...dimensions, ...metrics].map((column) => values[column]);
  }));
  return Response.json({ columnHeaders: [...dimensions, ...metrics].map((name) => ({ name })), rows });
}
