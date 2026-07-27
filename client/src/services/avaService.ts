import { Candidate, CandidateStatus, AGENT_SUBSTATUS_MAP, EXEMPT_SUBSTATUS_MAP } from '../types/candidate';

export interface AvaFitScore {
  score: number;
  label: string;
  insights: Array<{ type: 'positive' | 'warning' | 'neutral'; text: string }>;
}

export interface AvaOffer {
  salary: string;
  jobTitle: string;
  startDate: string;
  recruiter: string;
  salaryNote: string;
  status: string;
}

export interface AvaBatchEmail {
  candidateId: string;
  subject: string;
  body: string;
}

export interface AvaDocValidation {
  result: 'Validated' | 'Needs Review' | 'Rejected';
  confidence: number;
  reason: string;
}

export interface AvaAuditEvent {
  icon: string;
  iconBg: string;
  title: string;
  desc: string;
  tag: string;
  tagLabel: string;
  actor: string;
  date: string;
}

const apiCall = async (endpoint: string, body: Record<string, unknown>) => {
  const res = await fetch(`/api/ai/ava/${endpoint}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(err.error || 'AI request failed');
  }
  return res.json();
};

export const AvaService = {
  async getFitScore(candidate: Candidate, requisitionName: string, pipelineType: string): Promise<AvaFitScore> {
    return apiCall('fit-score', {
      candidate: {
        name: candidate.fullName,
        currentTitle: candidate.currentJobTitle || 'N/A',
        currentCompany: candidate.currentCompany || 'N/A',
        currentSalary: candidate.currentSalary || 'N/A',
        expectedSalary: candidate.expectedSalary || 'N/A',
        experience: candidate.yearsOfExperience || 'N/A',
        noticePeriod: candidate.noticePeriod || 'N/A',
        language: candidate.primaryLanguage || 'English',
        nationality: candidate.nationality || 'N/A',
        status: candidate.status,
        subStatus: candidate.subStatus,
      },
      requisitionName,
      pipelineType,
      client: candidate.client,
    });
  },

  async getStageRecommendation(candidates: Candidate[], requisitionName: string, pipelineType: string): Promise<string> {
    const data = await apiCall('stage-recommendation', {
      candidates: candidates.map(c => ({
        id: c.candidateId,
        name: c.fullName,
        status: c.status,
        subStatus: c.subStatus,
        score: (c as any).aiScore || 'N/A',
      })),
      requisitionName,
      pipelineType,
    });
    return data.recommendation;
  },

  async generateOffer(candidate: Candidate, requisitionName: string): Promise<AvaOffer> {
    return apiCall('generate-offer', {
      candidateName: candidate.fullName,
      expectedSalary: candidate.expectedSalary || '₱20,000/mo',
      requisitionName,
      recruiter: candidate.recruiter || 'Sarah Chen',
    });
  },

  async scheduleInterview(candidate: Candidate, stage: string, hiringManager: string, location: string): Promise<string> {
    const data = await apiCall('schedule-interview', {
      candidateName: candidate.fullName,
      stage,
      hiringManager,
      location,
    });
    return data.suggestion;
  },

  async summarizeNotes(candidateName: string, notes: string[]): Promise<string> {
    const data = await apiCall('summarize-notes', {
      candidateName,
      notes,
    });
    return data.summary;
  },

  async batchStatusEmail(candidates: Candidate[], requisitionName: string): Promise<AvaBatchEmail[]> {
    const data = await apiCall('batch-email', {
      candidates: candidates.map(c => ({
        id: c.candidateId,
        name: c.fullName,
        status: c.status,
        subStatus: c.subStatus,
      })),
      requisitionName,
    });
    return data.emails;
  },

  async validateDocument(docName: string, fileName: string): Promise<AvaDocValidation> {
    return apiCall('validate-doc', {
      docName,
      fileName,
    });
  },

  async chat(messages: Array<{ role: string; content: string }>, context: {
    pipelineType: string;
    requisitionName: string;
    candidateCount: number;
    selectedCandidate?: string;
    stages: Array<{ name: string; count: number }>;
  }): Promise<string> {
    const data = await apiCall('chat', { messages, context });
    return data.reply;
  },

  detectSalaryGap(candidate: Candidate, pipelineType: string): { hasGap: boolean; percentage: number } {
    const bandMax = pipelineType === 'Exempt' ? 85000 : 22000;
    const salaryStr = candidate.expectedSalary || '';
    const match = salaryStr.replace(/[₱$,]/g, '').match(/(\d+)/);
    if (!match) return { hasGap: false, percentage: 0 };
    const expected = parseInt(match[1]);
    if (expected <= 0) return { hasGap: false, percentage: 0 };
    const gap = ((expected - bandMax) / bandMax) * 100;
    return { hasGap: gap > 5, percentage: Math.round(gap) };
  },
};
