import { copperlineWorld } from "./world";
import { incidents } from "./incidents";
import type { Incident, World } from "./types";

/** Package shape for Sim Hours Import & check (adapt field names if Author skill differs). */
export interface WorldPackage {
  schema: "copperline.simhours.world/v1";
  world: World;
  incidents: Incident[];
}

export function buildPackage(): WorldPackage {
  return {
    schema: "copperline.simhours.world/v1",
    world: copperlineWorld,
    incidents,
  };
}

export { copperlineWorld, incidents };
export type { World, Incident, WorldPackage };
