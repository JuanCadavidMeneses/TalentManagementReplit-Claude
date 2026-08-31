import type {
  EmailTemplate,
  EmailTemplateCatalog,
} from "../pages/recruiting/admin/emailTemplateTypes";

async function jsonFetch<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const res = await fetch(input, init);
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      const body = await res.json();
      if (body?.error) message = body.error;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }
  return res.json();
}

export class EmailTemplateApi {
  static async getAll(): Promise<EmailTemplate[]> {
    try {
      return await jsonFetch<EmailTemplate[]>("/api/email-templates");
    } catch (error) {
      console.error("Error loading email templates from API:", error);
      return [];
    }
  }

  static async getCatalog(): Promise<EmailTemplateCatalog | null> {
    try {
      return await jsonFetch<EmailTemplateCatalog>(
        "/api/email-templates/catalog",
      );
    } catch (error) {
      console.error("Error loading email templates catalog:", error);
      return null;
    }
  }

  static async getById(id: string): Promise<EmailTemplate | undefined> {
    try {
      return await jsonFetch<EmailTemplate>(`/api/email-templates/${id}`);
    } catch (error) {
      console.error("Error loading email template by id:", error);
      return undefined;
    }
  }

  static async create(
    payload: Omit<EmailTemplate, "id" | "createdAt" | "updatedAt" | "deletedAt">,
  ): Promise<EmailTemplate> {
    return jsonFetch<EmailTemplate>("/api/email-templates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  }

  static async update(
    id: string,
    patch: Partial<
      Omit<EmailTemplate, "id" | "createdAt" | "updatedAt" | "deletedAt">
    >,
  ): Promise<EmailTemplate> {
    return jsonFetch<EmailTemplate>(`/api/email-templates/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
  }

  static async delete(id: string): Promise<void> {
    const res = await fetch(`/api/email-templates/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  }

  static async duplicate(id: string): Promise<EmailTemplate> {
    return jsonFetch<EmailTemplate>(`/api/email-templates/${id}/duplicate`, {
      method: "POST",
    });
  }
}
