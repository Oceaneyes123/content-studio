export function captions(words, mode = "cinematic", protectedIndices = []) {
  const size = { cinematic: 6, emphasis: 3, kinetic: 2, clean: 6 }[mode];
  if (!size) throw Error("Unknown caption mode");
  const cards = [];
  let group = [];
  function flush() {
    if (group.length)
      cards.push({
        start: group[0].start,
        end: group.at(-1).end,
        text: group.map((w) => w.word).join(" "),
        burn: mode !== "clean",
      });
    group = [];
  }
  words.forEach((w, i) => {
    if (protectedIndices.includes(i) || w.start - group.at(-1)?.end > 0.35)
      flush();
    group.push(w);
    if (group.length >= size || /[.!?,;:]$/.test(w.word)) flush();
  });
  flush();
  return cards;
}
export function srt(cards) {
  const stamp = (t) =>
    new Date(Math.round(t * 1000))
      .toISOString()
      .slice(11, 23)
      .replace(".", ",");
  return cards
    .map((c, i) =>
      [i + 1, stamp(c.start) + " --> " + stamp(c.end), c.text, ""].join("\n"),
    )
    .join("\n");
}
