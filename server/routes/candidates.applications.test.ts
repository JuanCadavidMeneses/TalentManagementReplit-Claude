import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import express from 'express';
import type { Server } from 'http';
import candidatesRouter from './candidates.js';

/**
 * Integration test for the multi-application lookup endpoint
 * (GET /api/candidates/:id/applications), run against the seeded dev DB.
 * Ryan Dela Rosa (CAND-004) is seeded with 3 applications by
 * seedMultiApplicationExamples in server/seed/seedCandidates.ts.
 */
interface ApplicationResponse {
  id: string;
  candidateId: string;
  requisitionId: string;
  positionApplied: string;
  applicationId: string;
  applicationDate: string;
  status: string;
  workLocation: string;
  documentStatus: string;
  isCurrent: boolean;
}

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  const app = express();
  app.use(express.json());
  app.use('/api', candidatesRouter);
  await new Promise<void>((resolve) => {
    server = app.listen(0, () => resolve());
  });
  const address = server.address();
  if (typeof address === 'object' && address) {
    baseUrl = `http://127.0.0.1:${address.port}`;
  }
});

afterAll(async () => {
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

describe('GET /api/candidates/:id/applications', () => {
  it('returns all applications for a multi-application person (Ryan Dela Rosa)', async () => {
    const res = await fetch(`${baseUrl}/api/candidates/CAND-004/applications`);
    expect(res.status).toBe(200);
    const apps = (await res.json()) as ApplicationResponse[];
    expect(Array.isArray(apps)).toBe(true);
    expect(apps.length).toBeGreaterThanOrEqual(3);

    const current = apps.filter((a) => a.isCurrent);
    expect(current).toHaveLength(1);
    expect(current[0].candidateId).toBe('CAND-004');

    const reqIds = apps.map((a) => a.requisitionId);
    expect(reqIds).toContain('56001');
    expect(reqIds).toContain('56003');
    expect(reqIds).toContain('56004');

    for (const a of apps) {
      expect(a).toMatchObject({
        id: expect.any(String),
        candidateId: expect.any(String),
        requisitionId: expect.any(String),
        applicationId: expect.stringMatching(/^\d+$/), // digits-only convention
        status: expect.any(String),
      });
    }
  });

  it('returns a single application for a single-application candidate', async () => {
    const res = await fetch(`${baseUrl}/api/candidates/CAND-001/applications`);
    expect(res.status).toBe(200);
    const apps = (await res.json()) as ApplicationResponse[];
    expect(apps).toHaveLength(1);
    expect(apps[0].isCurrent).toBe(true);
    expect(apps[0].candidateId).toBe('CAND-001');
  });

  it('404s for an unknown candidate', async () => {
    const res = await fetch(`${baseUrl}/api/candidates/DOES-NOT-EXIST/applications`);
    expect(res.status).toBe(404);
  });
});
