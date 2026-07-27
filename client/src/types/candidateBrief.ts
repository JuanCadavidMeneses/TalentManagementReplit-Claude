export type BriefStatus = 'READY' | 'STALE' | 'ERROR';
export type RiskSeverity = 'LOW' | 'MEDIUM' | 'HIGH';
export type EvidenceSource = 'Resume' | 'Form' | 'Notes';
export type TimelineActor = 'Candidate' | 'Recruiter' | 'System';

export interface RoleFitHighlight {
  title: string;
  bullets: string[];
}

export interface SkillEvidence {
  skill: string;
  evidence: string;
  source: EvidenceSource;
  ref?: string;
}

export interface RiskFlag {
  risk: string;
  severity: RiskSeverity;
  rationale: string;
  suggestion: string;
}

export interface ExperienceSnapshot {
  yearsApprox?: number;
  lastRole?: string;
  lastEmployer?: string;
  location?: string;
  languages?: string[];
}

export interface BriefTimelineEntry {
  date: string;
  event: string;
  actor: TimelineActor;
  details?: string;
}

export interface CandidateBriefContent {
  headline: string;
  roleFitHighlights: RoleFitHighlight[];
  keySkillsEvidence: SkillEvidence[];
  risksAndFlags: RiskFlag[];
  experienceSnapshot: ExperienceSnapshot;
  missingInfo: string[];
  interactionTimeline: BriefTimelineEntry[];
  recommendedNextActions: string[];
}

export interface CandidateBrief {
  id: string;
  candidateId: string;
  version: number;
  generatedAt: string;
  generatedBy: string;
  sourceSnapshotHash: string;
  content: CandidateBriefContent;
  status: BriefStatus;
  errorMessage?: string;
}
