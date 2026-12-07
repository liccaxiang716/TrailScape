import { createContext, useContext } from "react";
import type { TrailConfig } from "./trailCatalog";
import { trailConfigs } from "./trailCatalog";
export const TrailContext = createContext<TrailConfig>(trailConfigs.yosemite);
export const useTrail = () => useContext(TrailContext);
