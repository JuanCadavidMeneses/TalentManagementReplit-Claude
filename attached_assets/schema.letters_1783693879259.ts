export const employeeLetterV4Templates = pgTable(
  "employee_letter_v4_templates",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    letterType: text("letter_type").notNull().default("System Generated"),
    letterCategory: text("letter_category"),
    geos: json("geos").notNull().$type<string[]>(),
    states: json("states").$type<string[]>(),
    status: text("status").notNull().default("Draft"),
    version: text("version").notNull().default("1"),
    requiresSignature: boolean("requires_signature").notNull().default(false),
    docxBlob: text("docx_blob"),
    htmlContent: text("html_content"),
    schema: json("schema").$type<{
      components: Array<{
        id: string;
        type: string;
        label: string;
        required?: boolean;
        options?: Array<{ label: string; value: string }>;
        useApiDataSource?: boolean;
        mappedOptions?: Array<{
          customLabel: string;
          apiValue: string;
          apiLabel: string;
        }>;
        apiOptions?: Array<{ label: string; value: string }>;
        dataSourceUrl?: string;
        dataSourceMethod?: "GET" | "POST";
        dataSourceLabelField?: string;
        dataSourceValueField?: string;
        dataConnector?: string;
        visibleWhen?: string;
        renderMode?: "MergeOnly" | "Fillable" | "Hidden";
        defaultValue?: string;
        tokenBinding?: string;
        matrixRows?: string[];
        matrixColumns?: string[];
      }>;
    }>(),
    tokensUsed: json("tokens_used").$type<string[]>(),
    connectorsUsed: json("connectors_used").$type<string[]>(),
    changelog: json("changelog").$type<
      Array<{
        version: string;
        date: string;
        author: string;
        notes: string;
      }>
    >(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
);

export type EmployeeLetterV4TemplateDB =
  typeof employeeLetterV4Templates.$inferSelect;
export type NewEmployeeLetterV4TemplateDB =
  typeof employeeLetterV4Templates.$inferInsert;

export const LETTER_CATEGORY_VALUES = [
  'Change Letter',
  'Termination Letter',
  'Certificate Of Employment',
  'Relieving Letter',
  'Redeployment',
  'Ammendment Of Contract',
  'EOC Production',
  'Salary Verification',
  'Temporary Contract Extension',
  'Address Verification',
] as const;
export type LetterCategoryValue = (typeof LETTER_CATEGORY_VALUES)[number];

export const employeeGeneratedLetters = pgTable("employee_generated_letters", {
  id: text("id").primaryKey(),
  employeeId: text("employee_id").notNull(),
  templateId: text("template_id"),
  templateName: text("template_name").notNull(),
  letterName: text("letter_name").notNull(),
  htmlContent: text("html_content").notNull(),
  mergedContent: text("merged_content"),
  generatedBy: text("generated_by").notNull().default("System"),
  status: text("status").notNull().default("generated"),
  signatureRequired: boolean("signature_required").notNull().default(false),
  signatureData: text("signature_data"),
  signedAt: timestamp("signed_at"),
  signedByName: text("signed_by_name"),
  pdfContent: text("pdf_content"),
  batchId: text("batch_id"),
  deliveryChannels: json("delivery_channels").$type<string[]>(),
  viewedAt: timestamp("viewed_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type EmployeeGeneratedLetterDB =
  typeof employeeGeneratedLetters.$inferSelect;
export type NewEmployeeGeneratedLetterDB =
  typeof employeeGeneratedLetters.$inferInsert;

// Bulk Send Employee Letters Tables

export const letterBatches = pgTable("letter_batches", {
  id: text("id").primaryKey(),
  batchName: text("batch_name").notNull(),
  templateId: text("template_id").notNull(),
  templateName: text("template_name").notNull(),
  filtersJson: json("filters_json").$type<{
    geos: string[];
    profitCenters: string[];
    functionalAreas: string[];
    costCenters: string[];
  }>(),
  audienceCount: integer("audience_count").notNull().default(0),
  deliveryChannels: json("delivery_channels").$type<string[]>(),
  requiresSignature: boolean("requires_signature").notNull().default(false),
  signatureDueDate: text("signature_due_date"),
  status: text("status").notNull().default("In Progress"),
  deliveredCount: integer("delivered_count").notNull().default(0),
  viewedCount: integer("viewed_count").notNull().default(0),
  signedCount: integer("signed_count").notNull().default(0),
  failedCount: integer("failed_count").notNull().default(0),
  createdBy: text("created_by").notNull().default("System"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type LetterBatchDB = typeof letterBatches.$inferSelect;
export type NewLetterBatchDB = typeof letterBatches.$inferInsert;

export const bulkSendEmployees = pgTable("bulk_send_employees", {
  id: text("id").primaryKey(),
  employeeId: text("employee_id").notNull(),
  name: text("name").notNull(),
  email: text("email"),
  geo: text("geo").notNull(),
  profitCenter: text("profit_center").notNull(),
  functionalArea: text("functional_area").notNull(),
  costCenter: text("cost_center").notNull(),
  department: text("department"),
  jobTitle: text("job_title"),
  jobGrade: text("job_grade"),
  laborCategory: text("labor_category"),
  employeeClass: text("employee_class"),
  workLocation: text("work_location"),
  vertical: text("vertical"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type BulkSendEmployeeDB = typeof bulkSendEmployees.$inferSelect;
export type NewBulkSendEmployeeDB = typeof bulkSendEmployees.$inferInsert;

export const notifications = pgTable("notifications", {
  id: text("id").primaryKey(),
  employeeId: text("employee_id").notNull(),
  letterId: text("letter_id"),
  batchId: text("batch_id"),
  source: text("source").notNull().default("EngageHR"),
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  isRead: boolean("is_read").notNull().default(false),
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type NotificationDB = typeof notifications.$inferSelect;
export type NewNotificationDB = typeof notifications.$inferInsert;

export const signatureEvents = pgTable("signature_events", {
  id: text("id").primaryKey(),
  letterId: text("letter_id").notNull(),
  employeeId: text("employee_id").notNull(),
  signedName: text("signed_name").notNull(),
  method: text("method").notNull().default("typed"),
  signedAt: timestamp("signed_at").notNull().defaultNow(),
});

export type SignatureEventDB = typeof signatureEvents.$inferSelect;
export type NewSignatureEventDB = typeof signatureEvents.$inferInsert;
export const tokens = pgTable("tokens", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  label: text("label").notNull(),
  type: text("type").notNull().default("text"),
  category: text("category"),
  sample: text("sample"),
  format: text("format"),
  required: boolean("required").default(false),
  status: text("status").notNull().default("Active"),
  group: text("group"),
  description: text("description"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type TokenDB = typeof tokens.$inferSelect;
export type NewTokenDB = typeof tokens.$inferInsert;
