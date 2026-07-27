import { OfferTemplate, DEFAULT_TOKENS } from '../types/offerLetter';
import type { LetterTemplate } from '../pages/recruiting/admin/offerLetterTypes';

export function letterTemplateToOfferTemplate(lt: LetterTemplate): OfferTemplate {
  return {
    meta: {
      id: lt.id,
      name: lt.name,
      letterType: 'Offer Letter',
      letterCategory: 'Offer Letter',
      subcategory: lt.letterType === 'Verbal Offer' ? 'Verbal Offer' : 'Legal Offer',
      geo: lt.country,
      locale: 'en-US',
      paper: 'Letter',
      enabled: lt.status === 'Active',
      createdAt: lt.createdAt,
      updatedAt: lt.updatedAt,
    },
    html: lt.content || '',
    tokens: DEFAULT_TOKENS,
  };
}

export class LetterTemplateApi {
  static async getAll(): Promise<LetterTemplate[]> {
    try {
      const res = await fetch('/api/letter-templates');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (error) {
      console.error('Error loading letter templates from API:', error);
      return [];
    }
  }

  static async getById(id: string): Promise<LetterTemplate | undefined> {
    try {
      const res = await fetch(`/api/letter-templates/${id}`);
      if (!res.ok) return undefined;
      return await res.json();
    } catch (error) {
      console.error('Error loading letter template from API:', error);
      return undefined;
    }
  }
}

export class OfferLetterStorage {
  static async getAll(): Promise<OfferTemplate[]> {
    try {
      const res = await fetch('/api/templates');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (error) {
      console.error('Error loading templates from API:', error);
      return [];
    }
  }

  static async getById(id: string): Promise<OfferTemplate | undefined> {
    try {
      const res = await fetch(`/api/templates/${id}`);
      if (!res.ok) return undefined;
      return await res.json();
    } catch (error) {
      console.error('Error loading template from API:', error);
      return undefined;
    }
  }

  static async create(template: OfferTemplate): Promise<void> {
    try {
      const res = await fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(template),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    } catch (error) {
      console.error('Error creating template:', error);
      throw error;
    }
  }

  static async update(id: string, updatedTemplate: OfferTemplate): Promise<void> {
    try {
      const res = await fetch(`/api/templates/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedTemplate),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    } catch (error) {
      console.error('Error updating template:', error);
      throw error;
    }
  }

  static async delete(id: string): Promise<void> {
    try {
      const res = await fetch(`/api/templates/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    } catch (error) {
      console.error('Error deleting template:', error);
      throw error;
    }
  }

  static async duplicate(id: string): Promise<OfferTemplate | null> {
    try {
      const template = await this.getById(id);
      if (!template) return null;

      const newTemplate: OfferTemplate = {
        ...template,
        meta: {
          ...template.meta,
          id: crypto.randomUUID(),
          name: `${template.meta.name} (Copy)`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      };

      await this.create(newTemplate);
      return newTemplate;
    } catch (error) {
      console.error('Error duplicating template:', error);
      return null;
    }
  }

  static async toggleEnabled(id: string): Promise<void> {
    try {
      const res = await fetch(`/api/templates/${id}/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
    } catch (error) {
      console.error('Error toggling template:', error);
      throw error;
    }
  }
}
