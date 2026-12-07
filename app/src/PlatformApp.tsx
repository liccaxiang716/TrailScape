import App from "./App";
import { PlatformProvider } from "./platform";
import { placeEntry } from "./planning/fieldEncounter";
import "./style.css";
import "./readability.css";
import "./workspace.css";
import "./maps/map-experience.css";
import "./planning/field-guide.css";
import "./planning/landscape-colors.css";
import "./components/atlas-cover.css";
import "./screen-typography.css";
import "./explorer.css";
import "./place-stories.css";
import "./field-planner.css";

export default function PlatformApp() {
  return <PlatformProvider><App entryPlace={placeEntry(new URLSearchParams(window.location.search))}/></PlatformProvider>;
}
