// The name AAWAS in its own lettering, drawn for this website: low, broad and strong, with sharp corners.
// It is a drawing, not a font: the letters exist only here. It takes the colour of the text around it and
// is hidden from screen readers (the logo in the header names the site).
// <WordMark className="h-20 w-auto text-white" />
const A = "M0 100 58 0H100L158 100H124L111.5 77H60L72 55H99.5L79 18 34 100Z";
const W = "M0 0H33L66 66 96 0H126L156 66 189 0H222L172 100H141L111 34 81 100H50Z";
const S =
  "M146 0 133 24H42C35 24 31 27 31 31.5S35 39 42 39H110C136 39 150 50 150 69.5S136 100 110 100H4L17 76H108C115 76 119 73 119 68.5S115 61 108 61H40C14 61 0 50 0 30.5S14 0 40 0Z";
// Where each letter starts: A and W lean into each other
const LETTERS = [
  [0, A],
  [150, A],
  [272, W],
  [458, A],
  [622, S],
];

export default function WordMark({ className = "" }) {
  return (
    <svg viewBox="0 0 772 100" fill="currentColor" aria-hidden="true" className={className}>
      {LETTERS.map(([x, shape]) => (
        <path key={x} d={shape} transform={`translate(${x})`} />
      ))}
    </svg>
  );
}
