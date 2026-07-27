export class EmployeeLetterV4Storage {
  static async getAll() {
    return await db.select().from(employeeLetterV4Templates);
  }

  static async getById(id: string) {
    const results = await db.select().from(employeeLetterV4Templates).where(eq(employeeLetterV4Templates.id, id));
    return results[0] || null;
  }

  static async create(template: any) {
    const result = await db.insert(employeeLetterV4Templates).values(template).returning();
    return result[0];
  }

  static async update(id: string, template: any) {
    const result = await db
      .update(employeeLetterV4Templates)
      .set({ ...template, updatedAt: new Date() })
      .where(eq(employeeLetterV4Templates.id, id))
      .returning();
    return result[0];
  }

  static async delete(id: string) {
    await db.delete(employeeLetterV4Templates).where(eq(employeeLetterV4Templates.id, id));
  }
}

export class EmployeeGeneratedLetterStorage {
  static async getByEmployeeId(employeeId: string) {
    return await db.select().from(employeeGeneratedLetters).where(eq(employeeGeneratedLetters.employeeId, employeeId));
  }

  static async getById(id: string) {
    const results = await db.select().from(employeeGeneratedLetters).where(eq(employeeGeneratedLetters.id, id));
    return results[0] || null;
  }

  static async getByBatchId(batchId: string) {
    return await db.select().from(employeeGeneratedLetters)
      .where(eq(employeeGeneratedLetters.batchId, batchId))
      .orderBy(desc(employeeGeneratedLetters.createdAt));
  }

  static async create(letter: any) {
    const result = await db.insert(employeeGeneratedLetters).values(letter).returning();
    return result[0];
  }

  static async createMany(letters: any[]) {
    if (letters.length === 0) return [];
    const result = await db.insert(employeeGeneratedLetters).values(letters).returning();
    return result;
  }

  static async update(id: string, letter: any) {
    const result = await db
      .update(employeeGeneratedLetters)
      .set({ ...letter, updatedAt: new Date() })
      .where(eq(employeeGeneratedLetters.id, id))
      .returning();
    return result[0];
  }

  static async delete(id: string) {
    await db.delete(employeeGeneratedLetters).where(eq(employeeGeneratedLetters.id, id));
  }
}

// Bulk Send Storage Classes

export class LetterBatchStorage {
export class LetterBatchStorage {
  static normalizeStatus(batch: any) {
    if (!batch) return batch;
    const statusMap: Record<string, string> = {
      'Processing': 'In Progress',
      'Sent': 'Processed',
      'Completed': 'Processed',
    };
    if (batch.status && statusMap[batch.status]) {
      batch.status = statusMap[batch.status];
    }
    return batch;
  }

  static async getAll() {
    const results = await db.select().from(letterBatches).orderBy(desc(letterBatches.createdAt));
    return results.map(this.normalizeStatus);
  }

  static async getById(id: string) {
    const results = await db.select().from(letterBatches).where(eq(letterBatches.id, id));
    return this.normalizeStatus(results[0] || null);
  }

  static async create(batch: any) {
    const result = await db.insert(letterBatches).values(batch).returning();
    return result[0];
  }

  static async update(id: string, batch: any) {
    const result = await db
      .update(letterBatches)
      .set({ ...batch, updatedAt: new Date() })
      .where(eq(letterBatches.id, id))
      .returning();
    return result[0];
  }

  static async delete(id: string) {
    await db.delete(letterBatches).where(eq(letterBatches.id, id));
  }

  static async updateCounts(id: string) {
    const letters = await db.select().from(employeeGeneratedLetters)
      .where(eq(employeeGeneratedLetters.batchId, id));
    
    const counts = {
      deliveredCount: letters.length,
      viewedCount: letters.filter(l => l.viewedAt).length,
      signedCount: letters.filter(l => l.signedAt).length,
      failedCount: 0
    };

    return await this.update(id, counts);
  }
}

export class BulkSendEmployeeStorage {
export class BulkSendEmployeeStorage {
  static async getAll() {
    return await db.select().from(bulkSendEmployees).orderBy(bulkSendEmployees.name);
  }

  static async getFiltered(filters: { geos?: string[]; profitCenters?: string[]; functionalAreas?: string[]; costCenters?: string[]; workLocations?: string[]; verticals?: string[]; jobGrades?: string[]; jobTitles?: string[]; laborCategories?: string[]; employeeClasses?: string[]; domainIds?: string[] }) {
    let query = db.select().from(bulkSendEmployees);
    
    const conditions: any[] = [];
    
    if (filters.geos && filters.geos.length > 0 && !filters.geos.includes('All')) {
      conditions.push(inArray(bulkSendEmployees.geo, filters.geos));
    }
    if (filters.profitCenters && filters.profitCenters.length > 0 && !filters.profitCenters.includes('All')) {
      conditions.push(inArray(bulkSendEmployees.profitCenter, filters.profitCenters));
    }
    if (filters.functionalAreas && filters.functionalAreas.length > 0 && !filters.functionalAreas.includes('All')) {
      conditions.push(inArray(bulkSendEmployees.functionalArea, filters.functionalAreas));
    }
    if (filters.costCenters && filters.costCenters.length > 0 && !filters.costCenters.includes('All')) {
      conditions.push(inArray(bulkSendEmployees.costCenter, filters.costCenters));
    }
    if (filters.workLocations && filters.workLocations.length > 0 && !filters.workLocations.includes('All')) {
      conditions.push(inArray(bulkSendEmployees.workLocation, filters.workLocations));
    }
    if (filters.verticals && filters.verticals.length > 0 && !filters.verticals.includes('All')) {
      conditions.push(inArray(bulkSendEmployees.vertical, filters.verticals));
    }
    if (filters.jobGrades && filters.jobGrades.length > 0 && !filters.jobGrades.includes('All')) {
      conditions.push(inArray(bulkSendEmployees.jobGrade, filters.jobGrades));
    }
    if (filters.jobTitles && filters.jobTitles.length > 0 && !filters.jobTitles.includes('All')) {
      conditions.push(inArray(bulkSendEmployees.jobTitle, filters.jobTitles));
    }
    if (filters.laborCategories && filters.laborCategories.length > 0 && !filters.laborCategories.includes('All')) {
      conditions.push(inArray(bulkSendEmployees.laborCategory, filters.laborCategories));
    }
    if (filters.employeeClasses && filters.employeeClasses.length > 0 && !filters.employeeClasses.includes('All')) {
      conditions.push(inArray(bulkSendEmployees.employeeClass, filters.employeeClasses));
    }
    if (filters.domainIds && filters.domainIds.length > 0 && !filters.domainIds.includes('All')) {
      conditions.push(sql`split_part(${bulkSendEmployees.email}, '@', 1) IN (${sql.join(filters.domainIds.map(d => sql`${d}`), sql`, `)})`);
    }

    if (conditions.length > 0) {
      return await db.select().from(bulkSendEmployees).where(and(...conditions)).orderBy(bulkSendEmployees.name);
    }
    
    return await db.select().from(bulkSendEmployees).orderBy(bulkSendEmployees.name);
  }

  static async getById(id: string) {
    const results = await db.select().from(bulkSendEmployees).where(eq(bulkSendEmployees.id, id));
    return results[0] || null;
  }

  static async getByEmployeeId(employeeId: string) {
    const results = await db.select().from(bulkSendEmployees).where(eq(bulkSendEmployees.employeeId, employeeId));
    return results[0] || null;
  }

  static async create(employee: any) {
    const result = await db.insert(bulkSendEmployees).values(employee).returning();
    return result[0];
  }

  static async createMany(employees: any[]) {
    if (employees.length === 0) return [];
    const result = await db.insert(bulkSendEmployees).values(employees).returning();
    return result;
  }

  // Deterministic sample data for fields not present in the iqor_employees source.
  static readonly SAMPLE_PAY_GRADES = ['PG-01', 'PG-02', 'PG-03', 'PG-04', 'PG-05', 'PG-06', 'PG-07', 'PG-08'];
  static readonly SAMPLE_LABOR_CATEGORIES = ['Direct', 'Indirect', 'Administrative', 'Management', 'Support'];

  private static hashString(s: string): number {
    let h = 0;
    for (let i = 0; i < s.length; i++) {
      h = (h * 31 + s.charCodeAt(i)) >>> 0;
    }
    return h;
  }

  // Fill in Pay Grade (jobGrade) and Labor Category for any records missing them.
  // Values are assigned deterministically from the employee id so they stay stable
  // across restarts. Non-destructive: only touches rows where the field is empty.
  static async backfillSampleAttributes() {
    const all = await db.select().from(bulkSendEmployees);
    let updated = 0;
    for (const e of all) {
      const needsGrade = !e.jobGrade;
      const needsLabor = !e.laborCategory;
      if (!needsGrade && !needsLabor) continue;
      const h = this.hashString(e.employeeId || e.id);
      const patch: any = {};
      if (needsGrade) patch.jobGrade = this.SAMPLE_PAY_GRADES[h % this.SAMPLE_PAY_GRADES.length];
      if (needsLabor) patch.laborCategory = this.SAMPLE_LABOR_CATEGORIES[(h >>> 3) % this.SAMPLE_LABOR_CATEGORIES.length];
      await db.update(bulkSendEmployees).set(patch).where(eq(bulkSendEmployees.id, e.id));
      updated++;
    }
    return updated;
  }

  // Field accessors keyed by the filter param name. Single source of truth used by
  // both getDistinctValues and getFacets so new fields only need to be added once.
  private static readonly FIELD_ACCESSORS: Record<string, (e: any) => string> = {
    geos: (e) => e.geo ?? '',
    profitCenters: (e) => e.profitCenter ?? '',
    functionalAreas: (e) => e.functionalArea ?? '',
    costCenters: (e) => e.costCenter ?? '',
    workLocations: (e) => e.workLocation ?? '',
    verticals: (e) => e.vertical ?? '',
    jobGrades: (e) => e.jobGrade ?? '',
    jobTitles: (e) => e.jobTitle ?? '',
    laborCategories: (e) => e.laborCategory ?? '',
    employeeClasses: (e) => e.employeeClass ?? '',
    domainIds: (e) => (e.email ? (e.email.split('@')[0] || '') : ''),
  };

  static async getDistinctValues() {
    const all = await db.select().from(bulkSendEmployees);
    const result: Record<string, string[]> = {};
    for (const [key, accessor] of Object.entries(this.FIELD_ACCESSORS)) {
      result[key] = [...new Set(all.map(accessor).filter(Boolean))].sort();
    }
    return result;
  }

  // Directional cascading options. Given an ORDERED list of selected filters
  // (parent first), returns the available options for each row computed from the
  // intersection of all PRECEDING rows' selections only. This means changing a
  // parent never restricts an earlier filter and always narrows the children
  // below it. Returns one option array per input row, aligned by index.
  // Data-driven via FIELD_ACCESSORS — no hardcoded field relationships.
  static async getCascadeOptions(orderedFilters: { field: string; values: string[] }[]) {
    const all = await db.select().from(bulkSendEmployees);
    const accessors = this.FIELD_ACCESSORS;

    const optionsPerRow: string[][] = [];
    for (let i = 0; i < orderedFilters.length; i++) {
      const accessor = accessors[orderedFilters[i].field];
      if (!accessor) {
        optionsPerRow.push([]);
        continue;
      }
      const subset = all.filter((e) => {
        for (let j = 0; j < i; j++) {
          const parent = orderedFilters[j];
          const parentAccessor = accessors[parent.field];
          if (!parentAccessor) continue;
          if (parent.values.length > 0 && !parent.values.includes('All')) {
            if (!parent.values.includes(parentAccessor(e))) return false;
          }
        }
        return true;
      });
      optionsPerRow.push([...new Set(subset.map(accessor).filter(Boolean))].sort());
    }
    return optionsPerRow;
  }

  static async count() {
    const results = await db.select().from(bulkSendEmployees);
    return results.length;
  }
}

export class NotificationStorage {
export class SignatureEventStorage {
  static async create(event: any) {
    const result = await db.insert(signatureEvents).values(event).returning();
    return result[0];
  }

  static async getByLetterId(letterId: string) {
    const results = await db.select().from(signatureEvents).where(eq(signatureEvents.letterId, letterId));
    return results[0] || null;
  }
}

export class TemplateHistoryStorage {
