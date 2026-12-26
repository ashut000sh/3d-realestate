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
      className="flex h-pill w-pill shrink-0 items-center justify-center rounded-full lg:ios-glass"
    >
      <Icon name={dark ? "sun" : "moon"} className="h-5 w-5 lg:h-4.5 lg:w-4.5" />
    </button>
  );
}
