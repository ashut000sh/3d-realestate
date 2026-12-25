// "Still available", "Sold" (or "Rented") and "Pause", as a choice of three.
// <AvailabilityChoice type={listing.type} value={answer} onChange={setAnswer} />
import { availabilityAnswers } from "../utils/availability.js";
import { Radio } from "./Choice.jsx";

export default function AvailabilityChoice({ type, value, onChange }) {
  return (
    <fieldset className="grid gap-3">
      <legend className="sr-only">Is this home still available?</legend>
      {availabilityAnswers(type).map((answer) => (
        <Radio
          key={answer.value}
          name="answer"
          value={answer.value}
          label={answer.label}
          hint={answer.hint}
          checked={value === answer.value}
          onChange={() => onChange(answer.value)}
        />
      ))}
    </fieldset>
  );
}
