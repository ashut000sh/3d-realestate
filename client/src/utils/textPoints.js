// A description as short points: its lines, or its sentences when it is one block of text.
//   textPoints("Bright rooms. Ground floor: a hall and a kitchen.")
//     -> [{ text: "Bright rooms" }, { lead: "Ground floor", text: "a hall and a kitchen" }]
const SHORT_FORM = /(^|[\s(])(rs|no|nos|approx|st|mr|mrs|ms|dr|sq|ft|e\.g|i\.e)\.$/i; // no end of a sentence

function sentences(text) {
  const parts = text.replace(/([.!?])\s+(?=[\p{Lu}\d])/gu, "$1\n").split("\n");
  return parts.reduce((all, part) => {
    if (all.length > 0 && SHORT_FORM.test(all.at(-1))) all.push(`${all.pop()} ${part}`);
    else all.push(part);
    return all;
  }, []);
}

export function textPoints(text) {
  const lines = (text ?? "")
    .split(/\r?\n/)
    .map((line) => line.replace(/^\s*[-•*–]\s+/, "").trim())
    .filter(Boolean);
  const points = lines.length > 1 ? lines : sentences(lines[0] ?? "").filter(Boolean);
  return points.map((point) => {
    const whole = /[.!?]\s/.test(point) ? point : point.replace(/\.$/, ""); // one sentence needs no full stop
    const [, lead, rest] = whole.match(/^(\p{Lu}[^:.,]{2,28}):\s+(.+)$/su) ?? [];
    return lead ? { lead, text: rest } : { text: whole };
  });
}
