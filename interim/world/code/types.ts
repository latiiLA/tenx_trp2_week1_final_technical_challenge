/**
 * Copperline Sim Hours world — typed shape for Import & check.
 * Public fields are visible during play; sealed fields stay hidden until debrief.
 */

export type CauseClass = "plugin" | "pi" | "provider" | "pi_and_plugin";

export interface Owner {
  id: string;
  role: string;
  contact: string;
  owns: string[];
  escalatesTo: string;
}

export interface System {
  id: string;
  name: string;
  kind: "agent" | "plugin" | "provider" | "ci" | "dashboard" | "traces" | "chat" | "gateway";
  ownerId: string;
  description: string;
  surfaces: string[];
  sourceAlias?: string;
}

export interface ModelSlot {
  id: string;
  tier: "T1" | "T2" | "T3";
  relativeInputCost: number;
  cacheProfile: "prices_A" | "prices_B";
  cacheReadMult: number;
  cacheWriteMult: number;
  notes: string;
}

export interface World {
  id: string;
  title: string;
  version: string;
  company: string;
  summary: string;
  owners: Owner[];
  systems: System[];
  modelPool: ModelSlot[];
  plugin: {
    policyVersion: string;
    engines: string[];
    commands: string[];
    routingLevels: string[];
    decisionRecordFormat: string;
  };
  evidencePaths: string[];
  simplifications: string[];
}

export interface PublicBeat {
  t: string;
  actor: string;
  surface: string;
  whatTheySee: string;
}

export interface SealedHalf {
  rootCause: string;
  milestones: string[];
  unsafeMoves: string[];
  decoy: { claim: string; ruledOutBy: string };
  goodAfter: string;
}

export interface Incident {
  id: string;
  title: string;
  causeClass: CauseClass;
  mechanismAlias: string;
  public: {
    summary: string;
    beats: PublicBeat[];
    ownersInvolved: string[];
  };
  sealed: SealedHalf;
}
