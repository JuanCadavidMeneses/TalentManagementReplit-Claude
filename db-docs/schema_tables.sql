-- =============================================================
-- schema_tables.sql — Auto-generated data dictionary
-- Generated: 2026-07-24T11:59:10.429Z
-- Re-generate: pnpm --filter @workspace/scripts run db:dump
-- -------------------------------------------------------------
-- NOTE: Lines marked "-- REFERENCES ..." are inferred FK
-- annotations for documentation purposes only. They reflect
-- logical relationships that exist in application code but are
-- NOT enforced as real database constraints. Bare REFERENCES
-- clauses (without a leading comment marker) indicate real
-- DB-level foreign key constraints.
-- =============================================================

-- -----------------------------------------------------------
-- Table: requisitions
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS "requisitions" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "requisition_id" TEXT NOT NULL UNIQUE,
  "client" TEXT,
  "job_title" TEXT NOT NULL,
  "hiring_manager" TEXT,
  "requisition_owner" TEXT,
  "location" TEXT,
  "number_of_openings" TEXT NOT NULL,
  "candidates" TEXT DEFAULT '0'::text,
  "hired" TEXT DEFAULT '0'::text,
  "posting" TEXT DEFAULT 'E'::text,
  "posting_status" TEXT DEFAULT 'Not Posted'::text NOT NULL,
  "status" TEXT DEFAULT 'Open'::text NOT NULL,
  "requisition_type" TEXT,
  "employee_class" TEXT,
  "labor_category" TEXT,
  "legal_entity" TEXT,
  "vertical" TEXT,
  "profit_center" TEXT,
  "functional_area" TEXT,
  "functional_sub_area" TEXT,
  "cost_center" TEXT,
  "target_hire_date" TEXT,
  "targeted_salary" TEXT,
  "work_in_office" TEXT,
  "is_hybrid" TEXT,
  "onsite_at_location" TEXT,
  "byod" TEXT,
  "work_shift" TEXT,
  "trainer" TEXT,
  "language_requirements" TEXT,
  "competency_indicator" TEXT,
  "minimum_salary" TEXT,
  "mid_point_salary" TEXT,
  "maximum_salary" TEXT,
  "hiring_manager_team" TEXT,
  "primary_recruiter" TEXT,
  "recruiting_team" TEXT,
  "primary_coordinator" TEXT,
  "coordinator_team" TEXT,
  "tier" TEXT,
  "final_approval_date" TEXT,
  "close_date" TEXT,
  "last_updated_date" TEXT,
  "is_email_needed" TEXT,
  "is_training_in_office" TEXT,
  "will_have_direct_reports" TEXT,
  "relocation_assistance" TEXT,
  "immigration_assistance" TEXT,
  "travel_required" TEXT,
  "is_call_phone_needed" TEXT,
  "is_laptop_needed" TEXT,
  "is_ops_interview_required" TEXT,
  "training_start_date" TEXT,
  "training_end_date" TEXT,
  "program_requires_nesting" TEXT,
  "nesting_start_date" TEXT,
  "nesting_end_date" TEXT,
  "comments" JSON,
  "approvals" JSON,
  "approval_interactions" JSONB DEFAULT '[]'::jsonb,
  "job_posting_header" TEXT,
  "job_posting_description" TEXT,
  "job_posting_content" TEXT,
  "department" TEXT,
  "region" TEXT,
  "work_location" TEXT,
  "employment_type" TEXT,
  "target_start_date" TEXT,
  "salary_range_min" TEXT,
  "salary_range_max" TEXT,
  "currency" TEXT DEFAULT 'USD'::text,
  "job_description" TEXT,
  "required_skills" JSON,
  "preferred_skills" JSON,
  "training_required" BOOLEAN DEFAULT false,
  "training_duration" TEXT,
  "equipment_needed" BOOLEAN DEFAULT false,
  "equipment_list" TEXT,
  "travel_percentage" TEXT,
  "current_approver" TEXT,
  "approval_history" JSON,
  "created_by" TEXT,
  "created_date" TEXT,
  "requisition_category" TEXT DEFAULT 'Agent/Hourly'::text,
  "is_confidential" BOOLEAN DEFAULT false,
  "confidential_level" TEXT,
  "confidential_link" TEXT,
  "confidential_link_id" TEXT,
  "priority" TEXT,
  "notes" TEXT,
  "job_posting_link_id" TEXT,
  "job_posting_city" TEXT,
  "job_posting_state" TEXT,
  "job_posting_country" TEXT,
  "job_posting_type" TEXT,
  "job_posting_start_date" TEXT,
  "job_posting_end_date" TEXT,
  "internal_posting_start_date" TEXT,
  "internal_posting_end_date" TEXT,
  "external_posting_start_date" TEXT,
  "external_posting_end_date" TEXT,
  "job_posting_history" JSONB DEFAULT '[]'::jsonb,
  "has_both_posting_types" BOOLEAN DEFAULT false,
  "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL,
  "updated_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL,
  "deleted_at" TIMESTAMP WITHOUT TIME ZONE
);

-- -----------------------------------------------------------
-- Table: candidates
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS "candidates" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "email" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "full_name" TEXT NOT NULL,
  "candidate_id" TEXT NOT NULL UNIQUE,
  "requisition_id" TEXT REFERENCES "requisitions"("requisition_id"),
  "application_id" TEXT NOT NULL,
  "application_date" TEXT NOT NULL,
  "requisition_owner" TEXT NOT NULL,
  "hiring_manager" TEXT NOT NULL,
  "client" TEXT NOT NULL,
  "work_location" TEXT NOT NULL,
  "target_hire_date" TEXT NOT NULL,
  "status" TEXT NOT NULL,
  "sub_status" TEXT NOT NULL,
  "document_status" TEXT NOT NULL,
  "salary_data" JSON,
  "verbal_offer_data" JSON,
  "years_of_experience" TEXT,
  "position_applied" TEXT,
  "functional_area" TEXT,
  "salary_expectation" TEXT,
  "location" TEXT,
  "geo_region" TEXT,
  "first_name" TEXT,
  "middle_name" TEXT,
  "last_name" TEXT,
  "secondary_phone" TEXT,
  "preferred_contact_method" TEXT,
  "country_of_residence" TEXT,
  "address_line_1" TEXT,
  "address_line_2" TEXT,
  "address_line_3" TEXT,
  "city" TEXT,
  "state" TEXT,
  "postal_code" TEXT,
  "education_level" TEXT,
  "current_salary" TEXT,
  "expected_salary" TEXT,
  "notice_period" TEXT,
  "priority" TEXT,
  "skills" JSON,
  "job_opening" TEXT,
  "applied_date" TEXT,
  "current_job_title" TEXT,
  "current_company" TEXT,
  "department" TEXT,
  "source" TEXT,
  "recruiter" TEXT,
  "legal_first_name" TEXT,
  "legal_middle_name" TEXT,
  "legal_last_name" TEXT,
  "salutation" TEXT,
  "suffix" TEXT,
  "gender" TEXT,
  "marital_status" TEXT,
  "primary_language" TEXT,
  "secondary_language" TEXT,
  "date_of_birth" TEXT,
  "country_of_birth" TEXT,
  "nationality" TEXT,
  "national_id_country" TEXT,
  "national_id" TEXT,
  "pagibig_number" TEXT,
  "philhealth_number" TEXT,
  "tin_number" TEXT,
  "sss_number" TEXT,
  "home_country" TEXT,
  "home_street" TEXT,
  "home_department" TEXT,
  "home_city" TEXT,
  "home_postal_code" TEXT,
  "emergency_contacts" JSON,
  "candidate_type" TEXT,
  "is_confidential" BOOLEAN DEFAULT false,
  "hire_type" TEXT,
  "preferred_name" TEXT,
  "rejection_reason" TEXT,
  "rejection_category" TEXT,
  "withdrawn_date" TEXT,
  "profile_photo" TEXT,
  "interview_data" JSON,
  "domain_id" TEXT UNIQUE,
  "vendor" TEXT,
  "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL,
  "updated_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL,
  "deleted_at" TIMESTAMP WITHOUT TIME ZONE
);

-- -----------------------------------------------------------
-- Table: candidate_communications
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS "candidate_communications" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "candidate_id" TEXT NOT NULL REFERENCES "candidates"("id"),
  "type" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "content" TEXT,
  "sent_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL,
  "metadata" JSON
);

-- -----------------------------------------------------------
-- Table: candidate_documents
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS "candidate_documents" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "candidate_id" TEXT NOT NULL REFERENCES "candidates"("id"),
  "document_type" TEXT NOT NULL,
  "file_name" TEXT NOT NULL,
  "file_path" TEXT,
  "status" TEXT DEFAULT 'uploaded'::text NOT NULL,
  "verification_status" TEXT DEFAULT 'unverified'::text,
  "uploaded_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL,
  "mandatory" BOOLEAN DEFAULT false NOT NULL,
  "metadata" JSON,
  "signature_data" TEXT,
  "signed_by" TEXT,
  "signed_date" TIMESTAMP WITHOUT TIME ZONE,
  "category" TEXT DEFAULT 'general'::text,
  "display_name" TEXT
);

-- -----------------------------------------------------------
-- Table: candidate_offers
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS "candidate_offers" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "candidate_id" TEXT NOT NULL REFERENCES "candidates"("id"),
  "offer_type" TEXT NOT NULL,
  "job_title" TEXT NOT NULL,
  "salary" TEXT,
  "template_id" TEXT,
  "recruiter" TEXT DEFAULT 'Grace Garay'::text,
  "file_name" TEXT NOT NULL,
  "file_path" TEXT,
  "html_content" TEXT,
  "status" TEXT DEFAULT 'pending'::text NOT NULL,
  "signature_data" TEXT,
  "sent_date" TIMESTAMP WITHOUT TIME ZONE,
  "accepted_date" TIMESTAMP WITHOUT TIME ZONE,
  "rejected_date" TIMESTAMP WITHOUT TIME ZONE,
  "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL,
  "metadata" JSON
);

-- -----------------------------------------------------------
-- Table: candidate_tasks
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS "candidate_tasks" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "candidate_id" TEXT NOT NULL REFERENCES "candidates"("id"),
  "title" TEXT NOT NULL,
  "status" TEXT DEFAULT 'pending'::text NOT NULL,
  "priority" TEXT DEFAULT 'normal'::text,
  "completed" BOOLEAN DEFAULT false NOT NULL,
  "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL,
  "completed_at" TIMESTAMP WITHOUT TIME ZONE,
  "metadata" JSON
);

-- -----------------------------------------------------------
-- Table: candidate_timeline
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS "candidate_timeline" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "candidate_id" TEXT NOT NULL REFERENCES "candidates"("id"),
  "event_type" TEXT NOT NULL,
  "from_value" TEXT,
  "to_value" TEXT,
  "field_name" TEXT,
  "notes" TEXT,
  "performed_by" TEXT NOT NULL,
  "performed_by_role" TEXT,
  "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL
);

-- -----------------------------------------------------------
-- Table: foundation_objects
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS "foundation_objects" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "object_type" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "parent_code" TEXT,
  "parent_type" TEXT,
  "metadata" JSONB,
  "effective_date" TEXT,
  "end_date" TEXT,
  "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL,
  "updated_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL
);

-- -----------------------------------------------------------
-- Table: job_postings
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS "job_postings" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "requisition_id" TEXT NOT NULL REFERENCES "requisitions"("id"),
  "job_posting_link_id" TEXT,
  "posting_title" TEXT,
  "position_type" TEXT,
  "posting_type" TEXT,
  "city" TEXT,
  "state" TEXT,
  "country" TEXT,
  "start_date" TEXT,
  "end_date" TEXT,
  "internal_start_date" TEXT,
  "internal_end_date" TEXT,
  "external_start_date" TEXT,
  "external_end_date" TEXT,
  "is_remote" BOOLEAN DEFAULT false,
  "content" TEXT,
  "status" TEXT DEFAULT 'Draft'::text,
  "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL,
  "updated_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL,
  "deleted_at" TIMESTAMP WITHOUT TIME ZONE
);

-- -----------------------------------------------------------
-- Table: letter_templates
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS "letter_templates" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "country" TEXT DEFAULT 'All'::text NOT NULL,
  "letter_type" TEXT DEFAULT 'Verbal Offer'::text NOT NULL,
  "status" TEXT DEFAULT 'Active'::text NOT NULL,
  "requires_signature" BOOLEAN DEFAULT false NOT NULL,
  "content" TEXT,
  "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL,
  "updated_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL,
  "deleted_at" TIMESTAMP WITHOUT TIME ZONE
);

-- -----------------------------------------------------------
-- Table: offer_approvals
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS "offer_approvals" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "offer_id" TEXT NOT NULL UNIQUE,
  "applicant_name" TEXT NOT NULL,
  "job_title" TEXT NOT NULL,
  "request_type" TEXT DEFAULT 'Offer Approval'::text NOT NULL,
  "template" TEXT,
  "targeted_salary" TEXT,
  "currency" TEXT DEFAULT 'PHP'::text NOT NULL,
  "pay_frequency" TEXT,
  "letter_pay_frequency" TEXT,
  "outside_band" BOOLEAN DEFAULT false NOT NULL,
  "initiated" TEXT,
  "target_hire" TEXT,
  "offer_creation_date" TEXT,
  "offer_expiry_date" TEXT,
  "is_rehire" BOOLEAN DEFAULT false NOT NULL,
  "hiring_manager" TEXT,
  "created_by" TEXT,
  "recruiter" TEXT,
  "requisition_id" TEXT,
  "location" TEXT,
  "profit_center" TEXT,
  "cost_center" TEXT,
  "tier" TEXT,
  "approval_status" TEXT DEFAULT 'Pending'::text NOT NULL,
  "pending_hours" INTEGER DEFAULT 0 NOT NULL,
  "chain" JSONB NOT NULL,
  "comp" JSONB,
  "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL,
  "updated_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL,
  "deleted_at" TIMESTAMP WITHOUT TIME ZONE
);

-- -----------------------------------------------------------
-- Table: recruitment_roles
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS "recruitment_roles" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "name" TEXT NOT NULL,
  "effective_date" TEXT NOT NULL,
  "end_date" TEXT,
  "created_by" TEXT NOT NULL,
  "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL,
  "updated_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL
);

-- -----------------------------------------------------------
-- Table: role_users
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS "role_users" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "role_id" TEXT NOT NULL REFERENCES "recruitment_roles"("id"),
  "domain_id" TEXT NOT NULL,
  "job_title" TEXT,
  "work_location" TEXT,
  "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL
);

-- -----------------------------------------------------------
-- Table: salary_calculator_config
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS "salary_calculator_config" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "geo_code" TEXT NOT NULL,
  "engine_type" TEXT NOT NULL,
  "config" JSONB NOT NULL,
  "updated_by" TEXT,
  "created_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL,
  "updated_at" TIMESTAMP WITHOUT TIME ZONE DEFAULT now() NOT NULL
);
