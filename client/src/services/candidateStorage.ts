import { Candidate } from '../types/candidate';
import { clearTrainersCache } from './trainersService';

export interface CandidateApplication {
  id: string;
  candidateId: string;
  requisitionId: string;
  positionApplied: string;
  applicationId: string;
  applicationDate: string;
  status: string;
  subStatus?: string;
  workLocation: string;
  documentStatus: string;
  isCurrent: boolean;
}

export class CandidateStorage {
  static async getAll(): Promise<Candidate[]> {
    try {
      const response = await fetch('/api/candidates');
      if (!response.ok) {
        throw new Error(`Failed to load candidates: ${response.status} ${response.statusText}`);
      }
      const candidates = await response.json();
      return candidates;
    } catch (error) {
      console.error('Error loading candidates from API:', error);
      throw error;
    }
  }

  static async getById(id: string): Promise<Candidate | undefined> {
    try {
      const response = await fetch(`/api/candidates/${id}`);
      if (!response.ok) {
        if (response.status === 404) {
          return undefined;
        }
        throw new Error(`Failed to load candidate ${id}: ${response.status} ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error(`Error loading candidate ${id} from API:`, error);
      throw error;
    }
  }

  /** All applications belonging to the same person (matched by email server-side). */
  static async getApplications(id: string): Promise<CandidateApplication[]> {
    try {
      const response = await fetch(`/api/candidates/${id}/applications`);
      if (!response.ok) {
        throw new Error(`Failed to load applications for ${id}: ${response.status} ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error(`Error loading applications for ${id} from API:`, error);
      throw error;
    }
  }

  static async create(candidate: Candidate): Promise<void> {
    try {
      const response = await fetch('/api/candidates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(candidate),
      });
      if (!response.ok) {
        throw new Error(`Failed to create candidate: ${response.status} ${response.statusText}`);
      }
      clearTrainersCache();
    } catch (error) {
      console.error('Error creating candidate:', error);
      throw error;
    }
  }

  static async update(id: string, updatedCandidate: Candidate): Promise<void> {
    try {
      const response = await fetch(`/api/candidates/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedCandidate),
      });
      if (!response.ok) {
        throw new Error(`Failed to update candidate ${id}: ${response.status} ${response.statusText}`);
      }
      clearTrainersCache();
    } catch (error) {
      console.error(`Error updating candidate ${id}:`, error);
      throw error;
    }
  }

  static async delete(id: string): Promise<void> {
    try {
      const response = await fetch(`/api/candidates/${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) {
        throw new Error(`Failed to delete candidate ${id}: ${response.status} ${response.statusText}`);
      }
      clearTrainersCache();
    } catch (error) {
      console.error(`Error deleting candidate ${id}:`, error);
      throw error;
    }
  }

  static clearAll(): void {
    console.warn('clearAll() is deprecated - candidates are now in database');
  }

  static resetToMockData(): void {
    console.warn('resetToMockData() is deprecated - use /api/seed-data endpoint');
  }

  static seedMockData(): void {
    console.warn('seedMockData() is deprecated - use /api/seed-data endpoint');
  }
}
