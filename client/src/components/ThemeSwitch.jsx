// The button for light and dark colours, in the header. <ThemeSwitch />
import { switchTheme, useDark } from "../utils/theme.js";
import Icon from "./Icon.jsx";

export default function ThemeSwitch() {
  const dark = useDark();
  const label = dark ? "Switch to light colours" : "Switch to dark colours";
  return (
    <button
      type="button"
      onClick={(event) => switchTheme(event.currentTarget)}
      aria-label={label}
      title={label}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-ink/6"
    >
      <Icon name={dark ? "sun" : "moon"} className="h-5 w-5" />
    </button>
  );
}
