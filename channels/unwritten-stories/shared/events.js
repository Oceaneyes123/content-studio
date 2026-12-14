export function ordered(rows) {
  rows.forEach(({ start }, i) => {
    if (
      !Number.isFinite(start) ||
      start < 0 ||
      (i && start <= rows[i - 1].start)
    )
      throw Error("Invalid timeline at " + i);
  });
}
export function eventTimes(events, duration) {
  const times = {};
  for (const { id, time } of events) {
    if (
      !id ||
      id in times ||
      !Number.isFinite(time) ||
      time < 0 ||
      time >= duration
    )
      throw Error("Invalid event " + id);
    times[id] = time;
  }
  return times;
}
