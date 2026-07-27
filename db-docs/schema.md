# Database Schema

_Auto-generated data dictionary. Do not edit by hand._

- **Generated:** 2026-07-24T11:59:10.773Z
- **Re-generate:** `pnpm --filter @workspace/scripts run db:dump`
- **Source files:** [`schema_tables.sql`](./schema_tables.sql), [`DML.sql`](./DML.sql)

## Tables

- [`requisitions`](#requisitions)
- [`candidates`](#candidates)
- [`candidate_communications`](#candidate_communications)
- [`candidate_documents`](#candidate_documents)
- [`candidate_offers`](#candidate_offers)
- [`candidate_tasks`](#candidate_tasks)
- [`candidate_timeline`](#candidate_timeline)
- [`foundation_objects`](#foundation_objects)
- [`job_postings`](#job_postings)
- [`letter_templates`](#letter_templates)
- [`offer_approvals`](#offer_approvals)
- [`recruitment_roles`](#recruitment_roles)
- [`role_users`](#role_users)
- [`salary_calculator_config`](#salary_calculator_config)

## requisitions

**Rows:** 53

| Column | Type | Nullable | Default | Key | Description | Sample |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `text` | no |  | PK |  | `req-1780485041412-44` |
| `requisition_id` | `text` | no |  |  |  | `56044` |
| `client` | `text` | yes |  |  |  | `CREDIT ONE FINANCIAL` |
| `job_title` | `text` | no |  |  |  | `Customer Success Specialist` |
| `hiring_manager` | `text` | yes |  |  |  | `sarah.johnson` |
| `requisition_owner` | `text` | yes |  |  |  | `grace.garay` |
| `location` | `text` | yes |  |  |  | `Davao` |
| `number_of_openings` | `text` | no |  |  |  | `3` |
| `candidates` | `text` | yes | `'0'` |  |  | `0` |
| `hired` | `text` | yes | `'0'` |  |  | `0` |
| `posting` | `text` | yes | `'E'` |  |  | `Draft` |
| `posting_status` | `text` | no | `'Not Posted'` |  |  | `Not Posted` |
| `status` | `text` | no | `'Open'` |  |  | `Pending Approval` |
| `requisition_type` | `text` | yes |  |  |  | `New Position` |
| `employee_class` | `text` | yes |  |  |  | `Full-Time` |
| `labor_category` | `text` | yes |  |  |  | _null_ |
| `legal_entity` | `text` | yes |  |  |  | `1720` |
| `vertical` | `text` | yes |  |  |  | `VT07` |
| `profit_center` | `text` | yes |  |  |  | `CREDITOCS` |
| `functional_area` | `text` | yes |  |  |  | `OP01` |
| `functional_sub_area` | `text` | yes |  |  |  | `OP01_0002` |
| `cost_center` | `text` | yes |  |  |  | `PH011027` |
| `target_hire_date` | `text` | yes |  |  |  | `2026-08-01` |
| `targeted_salary` | `text` | yes |  |  |  | `$48,000` |
| `work_in_office` | `text` | yes |  |  |  | `Yes` |
| `is_hybrid` | `text` | yes |  |  |  | `No` |
| `onsite_at_location` | `text` | yes |  |  |  | `Davao` |
| `byod` | `text` | yes |  |  |  | `No` |
| `work_shift` | `text` | yes |  |  |  | `Day Shift` |
| `trainer` | `text` | yes |  |  |  | `john.smith` |
| `language_requirements` | `text` | yes |  |  |  | `English` |
| `competency_indicator` | `text` | yes |  |  |  | `Leading Team (LT)` |
| `minimum_salary` | `text` | yes |  |  |  | `$44,000` |
| `mid_point_salary` | `text` | yes |  |  |  | `$48,000` |
| `maximum_salary` | `text` | yes |  |  |  | `$54,000` |
| `hiring_manager_team` | `text` | yes |  |  |  | `Customer Service Team A` |
| `primary_recruiter` | `text` | yes |  |  |  | `grace.garay` |
| `recruiting_team` | `text` | yes |  |  |  | `Recruiting Team 1` |
| `primary_coordinator` | `text` | yes |  |  |  | `jennifer.martinez` |
| `coordinator_team` | `text` | yes |  |  |  | `HR Coordinators` |
| `tier` | `text` | yes |  |  |  | `Tier 1` |
| `final_approval_date` | `text` | yes |  |  |  | _null_ |
| `close_date` | `text` | yes |  |  |  | _null_ |
| `last_updated_date` | `text` | yes |  |  |  | `2026-06-03T11:10:41.412Z` |
| `is_email_needed` | `text` | yes |  |  |  | `Yes` |
| `is_training_in_office` | `text` | yes |  |  |  | `No` |
| `will_have_direct_reports` | `text` | yes |  |  |  | `No` |
| `relocation_assistance` | `text` | yes |  |  |  | `No` |
| `immigration_assistance` | `text` | yes |  |  |  | `No` |
| `travel_required` | `text` | yes |  |  |  | `No` |
| `is_call_phone_needed` | `text` | yes |  |  |  | `Yes` |
| `is_laptop_needed` | `text` | yes |  |  |  | `Yes` |
| `is_ops_interview_required` | `text` | yes |  |  |  | `Yes` |
| `training_start_date` | `text` | yes |  |  |  | `` |
| `training_end_date` | `text` | yes |  |  |  | `` |
| `program_requires_nesting` | `text` | yes |  |  |  | `No` |
| `nesting_start_date` | `text` | yes |  |  |  | _null_ |
| `nesting_end_date` | `text` | yes |  |  |  | _null_ |
| `comments` | `json` | yes |  |  |  | `[]` |
| `approvals` | `json` | yes |  |  |  | `[{"approver":"sarah.johnson","approverDomainId":"sarah.johnson","role":"Hirin…` |
| `approval_interactions` | `jsonb` | yes | `'[]'` |  |  | `[]` |
| `job_posting_header` | `text` | yes |  |  |  | `` |
| `job_posting_description` | `text` | yes |  |  |  | `` |
| `job_posting_content` | `text` | yes |  |  |  | _null_ |
| `department` | `text` | yes |  |  |  | _null_ |
| `region` | `text` | yes |  |  |  | _null_ |
| `work_location` | `text` | yes |  |  |  | `PHDS01` |
| `employment_type` | `text` | yes |  |  |  | _null_ |
| `target_start_date` | `text` | yes |  |  |  | _null_ |
| `salary_range_min` | `text` | yes |  |  |  | _null_ |
| `salary_range_max` | `text` | yes |  |  |  | _null_ |
| `currency` | `text` | yes | `'USD'` |  |  | `USD` |
| `job_description` | `text` | yes |  |  |  | _null_ |
| `required_skills` | `json` | yes |  |  |  | _null_ |
| `preferred_skills` | `json` | yes |  |  |  | _null_ |
| `training_required` | `boolean` | yes | `false` |  |  | `false` |
| `training_duration` | `text` | yes |  |  |  | _null_ |
| `equipment_needed` | `boolean` | yes | `false` |  |  | `false` |
| `equipment_list` | `text` | yes |  |  |  | _null_ |
| `travel_percentage` | `text` | yes |  |  |  | _null_ |
| `current_approver` | `text` | yes |  |  |  | _null_ |
| `approval_history` | `json` | yes |  |  |  | _null_ |
| `created_by` | `text` | yes |  |  |  | _null_ |
| `created_date` | `text` | yes |  |  |  | _null_ |
| `requisition_category` | `text` | yes | `'Agent/Hourly'` |  |  | `Exempt` |
| `is_confidential` | `boolean` | yes | `false` |  |  | `false` |
| `confidential_level` | `text` | yes |  |  |  | _null_ |
| `confidential_link` | `text` | yes |  |  |  | _null_ |
| `confidential_link_id` | `text` | yes |  |  |  | _null_ |
| `priority` | `text` | yes |  |  |  | _null_ |
| `notes` | `text` | yes |  |  |  | _null_ |
| `job_posting_link_id` | `text` | yes |  |  |  | _null_ |
| `job_posting_city` | `text` | yes |  |  |  | `Davao` |
| `job_posting_state` | `text` | yes |  |  |  | `Davao Region` |
| `job_posting_country` | `text` | yes |  |  |  | `Philippines` |
| `job_posting_type` | `text` | yes |  |  |  | `External` |
| `job_posting_start_date` | `text` | yes |  |  |  | `` |
| `job_posting_end_date` | `text` | yes |  |  |  | `` |
| `internal_posting_start_date` | `text` | yes |  |  |  | _null_ |
| `internal_posting_end_date` | `text` | yes |  |  |  | _null_ |
| `external_posting_start_date` | `text` | yes |  |  |  | _null_ |
| `external_posting_end_date` | `text` | yes |  |  |  | _null_ |
| `job_posting_history` | `jsonb` | yes | `'[]'` |  |  | `[]` |
| `has_both_posting_types` | `boolean` | yes | `false` |  |  | `false` |
| `created_at` | `timestamp without time zone` | no | `now()` |  |  | `2026-05-20T00:00:00.000Z` |
| `updated_at` | `timestamp without time zone` | no | `now()` |  |  | `2026-07-24T11:58:52.646Z` |
| `deleted_at` | `timestamp without time zone` | yes |  |  |  | _null_ |

## candidates

**Rows:** 181

| Column | Type | Nullable | Default | Key | Description | Sample |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `text` | no |  | PK |  | `03c195ef-f7eb-4653-ba91-3aadd27266a4` |
| `email` | `text` | no |  |  |  | `gary.ortega@example.com` |
| `phone` | `text` | no |  |  |  | `+63-926-136-1252` |
| `full_name` | `text` | no |  |  |  | `Gary Ortega` |
| `candidate_id` | `text` | no |  |  |  | `CAND-036` |
| `requisition_id` | `text` | yes |  | FK → [`requisitions.requisition_id`](#requisitions) |  | `56004` |
| `application_id` | `text` | no |  |  |  | `2025536` |
| `application_date` | `text` | no |  |  |  | `2025-03-10` |
| `requisition_owner` | `text` | no |  |  |  | `Maria Rodriguez` |
| `hiring_manager` | `text` | no |  |  |  | `Lisa Thompson` |
| `client` | `text` | no |  |  |  | `VERIZON` |
| `work_location` | `text` | no |  |  |  | `Davao` |
| `target_hire_date` | `text` | no |  |  |  | `2025-06-01` |
| `status` | `text` | no |  |  |  | `New Hire` |
| `sub_status` | `text` | no |  |  |  | `Hired` |
| `document_status` | `text` | no |  |  |  | `Completed` |
| `salary_data` | `json` | yes |  |  |  | _null_ |
| `verbal_offer_data` | `json` | yes |  |  |  | _null_ |
| `years_of_experience` | `text` | yes |  |  |  | `1-2 years` |
| `position_applied` | `text` | yes |  |  |  | `Collections Agent` |
| `functional_area` | `text` | yes |  |  |  | `Operations` |
| `salary_expectation` | `text` | yes |  |  |  | _null_ |
| `location` | `text` | yes |  |  |  | _null_ |
| `geo_region` | `text` | yes |  |  |  | `PHL` |
| `first_name` | `text` | yes |  |  |  | `Gary` |
| `middle_name` | `text` | yes |  |  |  | _null_ |
| `last_name` | `text` | yes |  |  |  | `Ortega` |
| `secondary_phone` | `text` | yes |  |  |  | _null_ |
| `preferred_contact_method` | `text` | yes |  |  |  | _null_ |
| `country_of_residence` | `text` | yes |  |  |  | _null_ |
| `address_line_1` | `text` | yes |  |  |  | _null_ |
| `address_line_2` | `text` | yes |  |  |  | _null_ |
| `address_line_3` | `text` | yes |  |  |  | _null_ |
| `city` | `text` | yes |  |  |  | `Davao City` |
| `state` | `text` | yes |  |  |  | `Davao del Sur` |
| `postal_code` | `text` | yes |  |  |  | `1036` |
| `education_level` | `text` | yes |  |  |  | _null_ |
| `current_salary` | `text` | yes |  |  |  | `₱34,000/mo` |
| `expected_salary` | `text` | yes |  |  |  | `₱38,000/mo` |
| `notice_period` | `text` | yes |  |  |  | `Immediate` |
| `priority` | `text` | yes |  |  |  | `Medium` |
| `skills` | `json` | yes |  |  |  | `["Customer Service","Communication","Problem Solving"]` |
| `job_opening` | `text` | yes |  |  |  | _null_ |
| `applied_date` | `text` | yes |  |  |  | _null_ |
| `current_job_title` | `text` | yes |  |  |  | `Help Desk Agent` |
| `current_company` | `text` | yes |  |  |  | `Sutherland` |
| `department` | `text` | yes |  |  |  | _null_ |
| `source` | `text` | yes |  |  |  | `LinkedIn` |
| `recruiter` | `text` | yes |  |  |  | `Grace Garay` |
| `legal_first_name` | `text` | yes |  |  |  | _null_ |
| `legal_middle_name` | `text` | yes |  |  |  | _null_ |
| `legal_last_name` | `text` | yes |  |  |  | _null_ |
| `salutation` | `text` | yes |  |  |  | _null_ |
| `suffix` | `text` | yes |  |  |  | _null_ |
| `gender` | `text` | yes |  |  |  | `Female` |
| `marital_status` | `text` | yes |  |  |  | `Married` |
| `primary_language` | `text` | yes |  |  |  | `English` |
| `secondary_language` | `text` | yes |  |  |  | _null_ |
| `date_of_birth` | `text` | yes |  |  |  | `10/09/1988` |
| `country_of_birth` | `text` | yes |  |  |  | `Philippines` |
| `nationality` | `text` | yes |  |  |  | `Filipino` |
| `national_id_country` | `text` | yes |  |  |  | _null_ |
| `national_id` | `text` | yes |  |  |  | `1036-2036-3036` |
| `pagibig_number` | `text` | yes |  |  |  | _null_ |
| `philhealth_number` | `text` | yes |  |  |  | _null_ |
| `tin_number` | `text` | yes |  |  |  | _null_ |
| `sss_number` | `text` | yes |  |  |  | _null_ |
| `home_country` | `text` | yes |  |  |  | _null_ |
| `home_street` | `text` | yes |  |  |  | _null_ |
| `home_department` | `text` | yes |  |  |  | _null_ |
| `home_city` | `text` | yes |  |  |  | _null_ |
| `home_postal_code` | `text` | yes |  |  |  | _null_ |
| `emergency_contacts` | `json` | yes |  |  |  | `[{"name":"Emergency Gary","relationship":"Parent","phone":"+63-900-1036","ema…` |
| `candidate_type` | `text` | yes |  |  |  | _null_ |
| `is_confidential` | `boolean` | yes | `false` |  |  | `false` |
| `hire_type` | `text` | yes |  |  |  | _null_ |
| `preferred_name` | `text` | yes |  |  |  | `Gar` |
| `rejection_reason` | `text` | yes |  |  |  | _null_ |
| `rejection_category` | `text` | yes |  |  |  | _null_ |
| `withdrawn_date` | `text` | yes |  |  |  | _null_ |
| `profile_photo` | `text` | yes |  |  |  | _null_ |
| `interview_data` | `json` | yes |  |  |  | _null_ |
| `domain_id` | `text` | yes |  |  |  | _null_ |
| `vendor` | `text` | yes |  |  |  | _null_ |
| `created_at` | `timestamp without time zone` | no | `now()` |  |  | `2026-06-03T11:10:41.771Z` |
| `updated_at` | `timestamp without time zone` | no | `now()` |  |  | `2026-06-03T11:10:41.771Z` |
| `deleted_at` | `timestamp without time zone` | yes |  |  |  | _null_ |

## candidate_communications

**Rows:** 4

| Column | Type | Nullable | Default | Key | Description | Sample |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `text` | no |  | PK |  | `comm-42e9c745-d771-4a3f-9a47-553b4343fc93-1` |
| `candidate_id` | `text` | no |  | FK → [`candidates.id`](#candidates) |  | `42e9c745-d771-4a3f-9a47-553b4343fc93` |
| `type` | `text` | no |  |  |  | `email` |
| `title` | `text` | no |  |  |  | `Interview Invitation` |
| `description` | `text` | no |  |  |  | `You have been invited to interview for the Senior Software Engineer position` |
| `content` | `text` | yes |  |  |  | `Dear Candidate,  We are pleased to invite you to interview for the Senior Sof…` |
| `sent_at` | `timestamp without time zone` | no | `now()` |  |  | `2024-02-01T00:00:00.000Z` |
| `metadata` | `json` | yes |  |  |  | _null_ |

## candidate_documents

**Rows:** 7

| Column | Type | Nullable | Default | Key | Description | Sample |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `text` | no |  | PK |  | `doc-42e9c745-d771-4a3f-9a47-553b4343fc93-1` |
| `candidate_id` | `text` | no |  | FK → [`candidates.id`](#candidates) |  | `42e9c745-d771-4a3f-9a47-553b4343fc93` |
| `document_type` | `text` | no |  |  |  | `Resume` |
| `file_name` | `text` | no |  |  |  | `CAND-002_Resume.pdf` |
| `file_path` | `text` | yes |  |  |  | `/documents/resume.pdf` |
| `status` | `text` | no | `'uploaded'` |  |  | `Uploaded` |
| `verification_status` | `text` | yes | `'unverified'` |  |  | `verified` |
| `uploaded_at` | `timestamp without time zone` | no | `now()` |  |  | `2024-02-05T00:00:00.000Z` |
| `mandatory` | `boolean` | no | `false` |  |  | `true` |
| `metadata` | `json` | yes |  |  |  | _null_ |
| `signature_data` | `text` | yes |  |  |  | _null_ |
| `signed_by` | `text` | yes |  |  |  | _null_ |
| `signed_date` | `timestamp without time zone` | yes |  |  |  | _null_ |
| `category` | `text` | yes | `'general'` |  |  | `general` |
| `display_name` | `text` | yes |  |  |  | _null_ |

## candidate_offers

**Rows:** 112

| Column | Type | Nullable | Default | Key | Description | Sample |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `text` | no |  | PK |  | `001e9948-5761-4877-a37b-10735ed5d337` |
| `candidate_id` | `text` | no |  | FK → [`candidates.id`](#candidates) |  | `1adbe618-e498-47eb-bd3d-e9ae95dcfc8f` |
| `offer_type` | `text` | no |  |  |  | `Verbal` |
| `job_title` | `text` | no |  |  |  | `Bilingual Customer Service Agent` |
| `salary` | `text` | yes |  |  |  | `₱25,000/mo` |
| `template_id` | `text` | yes |  |  |  | `verbal-offer-template` |
| `recruiter` | `text` | yes | `'Grace Garay'` |  |  | `Grace Garay` |
| `file_name` | `text` | no |  |  |  | `Verbal_Offer_CAND-006.pdf` |
| `file_path` | `text` | yes |  |  |  | `/offers/verbal_1adbe618-e498-47eb-bd3d-e9ae95dcfc8f.pdf` |
| `html_content` | `text` | yes |  |  |  | _null_ |
| `status` | `text` | no | `'pending'` |  |  | `accepted` |
| `signature_data` | `text` | yes |  |  |  | _null_ |
| `sent_date` | `timestamp without time zone` | yes |  |  |  | `2026-05-20T11:10:41.550Z` |
| `accepted_date` | `timestamp without time zone` | yes |  |  |  | `2026-05-27T11:10:41.550Z` |
| `rejected_date` | `timestamp without time zone` | yes |  |  |  | _null_ |
| `created_at` | `timestamp without time zone` | no | `now()` |  |  | `2026-05-20T11:10:41.550Z` |
| `metadata` | `json` | yes |  |  |  | `{"generatedBy":"seed"}` |

## candidate_tasks

**Rows:** 0

| Column | Type | Nullable | Default | Key | Description | Sample |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `text` | no |  | PK |  |  |
| `candidate_id` | `text` | no |  | FK → [`candidates.id`](#candidates) |  |  |
| `title` | `text` | no |  |  |  |  |
| `status` | `text` | no | `'pending'` |  |  |  |
| `priority` | `text` | yes | `'normal'` |  |  |  |
| `completed` | `boolean` | no | `false` |  |  |  |
| `created_at` | `timestamp without time zone` | no | `now()` |  |  |  |
| `completed_at` | `timestamp without time zone` | yes |  |  |  |  |
| `metadata` | `json` | yes |  |  |  |  |

## candidate_timeline

**Rows:** 0

| Column | Type | Nullable | Default | Key | Description | Sample |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `text` | no |  | PK |  |  |
| `candidate_id` | `text` | no |  | FK → [`candidates.id`](#candidates) |  |  |
| `event_type` | `text` | no |  |  |  |  |
| `from_value` | `text` | yes |  |  |  |  |
| `to_value` | `text` | yes |  |  |  |  |
| `field_name` | `text` | yes |  |  |  |  |
| `notes` | `text` | yes |  |  |  |  |
| `performed_by` | `text` | no |  |  |  |  |
| `performed_by_role` | `text` | yes |  |  |  |  |
| `created_at` | `timestamp without time zone` | no | `now()` |  |  |  |

## foundation_objects

**Rows:** 3392

| Column | Type | Nullable | Default | Key | Description | Sample |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `text` | no |  | PK |  | `candidate_field_schema-AUS` |
| `object_type` | `text` | no |  |  |  | `candidate_field_schema` |
| `code` | `text` | no |  |  |  | `AUS` |
| `name` | `text` | no |  |  |  | `AUS` |
| `parent_code` | `text` | yes |  |  |  | _null_ |
| `parent_type` | `text` | yes |  |  |  | _null_ |
| `metadata` | `jsonb` | yes |  |  |  | `{"country":"AUS","sections":{"address":{"title":"Address Information","fields…` |
| `effective_date` | `text` | yes |  |  |  | `2026-01-01` |
| `end_date` | `text` | yes |  |  |  | _null_ |
| `created_at` | `timestamp without time zone` | no | `now()` |  |  | `2026-06-03T11:10:41.404Z` |
| `updated_at` | `timestamp without time zone` | no | `now()` |  |  | `2026-07-24T11:58:52.178Z` |

## job_postings

**Rows:** 87

| Column | Type | Nullable | Default | Key | Description | Sample |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `text` | no |  | PK |  | `jp-req-1780485041412-44-backfill` |
| `requisition_id` | `text` | no |  | FK → [`requisitions.id`](#requisitions) |  | `req-1780485041412-44` |
| `job_posting_link_id` | `text` | yes |  |  |  | _null_ |
| `posting_title` | `text` | yes |  |  |  | `Customer Success Specialist` |
| `position_type` | `text` | yes |  |  |  | `New Position` |
| `posting_type` | `text` | yes |  |  |  | `External` |
| `city` | `text` | yes |  |  |  | `Davao` |
| `state` | `text` | yes |  |  |  | `Davao Region` |
| `country` | `text` | yes |  |  |  | `Philippines` |
| `start_date` | `text` | yes |  |  |  | `` |
| `end_date` | `text` | yes |  |  |  | `` |
| `internal_start_date` | `text` | yes |  |  |  | _null_ |
| `internal_end_date` | `text` | yes |  |  |  | _null_ |
| `external_start_date` | `text` | yes |  |  |  | _null_ |
| `external_end_date` | `text` | yes |  |  |  | _null_ |
| `is_remote` | `boolean` | yes | `false` |  |  | `false` |
| `content` | `text` | yes |  |  |  | _null_ |
| `status` | `text` | yes | `'Draft'` |  |  | `Draft` |
| `created_at` | `timestamp without time zone` | no | `now()` |  |  | `2026-06-03T11:10:42.705Z` |
| `updated_at` | `timestamp without time zone` | no | `now()` |  |  | `2026-06-03T11:10:42.705Z` |
| `deleted_at` | `timestamp without time zone` | yes |  |  |  | _null_ |

## letter_templates

**Rows:** 4

| Column | Type | Nullable | Default | Key | Description | Sample |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `text` | no |  | PK |  | `lt-5ff06a22-3a0f-4dc9-a422-b85b40a89e6f` |
| `name` | `text` | no |  |  |  | `Verbal Offer Col` |
| `country` | `text` | no | `'All'` |  |  | `COL` |
| `letter_type` | `text` | no | `'Verbal Offer'` |  |  | `Verbal Offer` |
| `status` | `text` | no | `'Active'` |  |  | `Active` |
| `requires_signature` | `boolean` | no | `false` |  |  | `false` |
| `content` | `text` | yes |  |  |  | `<div style='box-sizing: border-box; margin-bottom: 30pt; color: rgb(0, 0, 0);…` |
| `created_at` | `timestamp without time zone` | no | `now()` |  |  | `2026-07-10T16:10:58.939Z` |
| `updated_at` | `timestamp without time zone` | no | `now()` |  |  | `2026-07-14T14:10:27.441Z` |
| `deleted_at` | `timestamp without time zone` | yes |  |  |  | _null_ |

## offer_approvals

**Rows:** 10

| Column | Type | Nullable | Default | Key | Description | Sample |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `text` | no |  | PK |  | `oa-1001` |
| `offer_id` | `text` | no |  |  |  | `OFR-2026-1001` |
| `applicant_name` | `text` | no |  |  |  | `Maria Santos` |
| `job_title` | `text` | no |  |  |  | `Customer Service Agent` |
| `request_type` | `text` | no | `'Offer Approval'` |  |  | `Offer Approval` |
| `template` | `text` | yes |  |  |  | `Salaried / Non agent` |
| `targeted_salary` | `text` | yes |  |  |  | `28000` |
| `currency` | `text` | no | `'PHP'` |  |  | `PHP` |
| `pay_frequency` | `text` | yes |  |  |  | `Semi-monthly` |
| `letter_pay_frequency` | `text` | yes |  |  |  | `Monthly` |
| `outside_band` | `boolean` | no | `false` |  |  | `false` |
| `initiated` | `text` | yes |  |  |  | `07/16/2026` |
| `target_hire` | `text` | yes |  |  |  | `08/03/2026` |
| `offer_creation_date` | `text` | yes |  |  |  | `07/16/2026` |
| `offer_expiry_date` | `text` | yes |  |  |  | `07/30/2026` |
| `is_rehire` | `boolean` | no | `false` |  |  | `false` |
| `hiring_manager` | `text` | yes |  |  |  | `Michael Chen` |
| `created_by` | `text` | yes |  |  |  | `Ana Reyes` |
| `recruiter` | `text` | yes |  |  |  | `Sarah Chen` |
| `requisition_id` | `text` | yes |  |  |  | `56009` |
| `location` | `text` | yes |  |  |  | `Manila` |
| `profit_center` | `text` | yes |  |  |  | `PC-1100` |
| `cost_center` | `text` | yes |  |  |  | `CC-4501` |
| `tier` | `text` | yes |  |  |  | `Tier 2` |
| `approval_status` | `text` | no | `'Pending'` |  |  | `Pending` |
| `pending_hours` | `integer` | no | `0` |  |  | `52` |
| `chain` | `jsonb` | no |  |  |  | `[{"order":1,"state":"approved","comment":"Salary within band, good to proceed…` |
| `comp` | `jsonb` | yes |  |  |  | `[{"amount":"PHP 28,000","payout":"Semi-monthly","component":"Base salary"},{"…` |
| `created_at` | `timestamp without time zone` | no | `now()` |  |  | `2026-07-22T00:24:44.883Z` |
| `updated_at` | `timestamp without time zone` | no | `now()` |  |  | `2026-07-22T00:24:44.883Z` |
| `deleted_at` | `timestamp without time zone` | yes |  |  |  | _null_ |

## recruitment_roles

**Rows:** 8

| Column | Type | Nullable | Default | Key | Description | Sample |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `text` | no |  | PK |  | `role-001` |
| `name` | `text` | no |  |  |  | `Recruiter` |
| `effective_date` | `text` | no |  |  |  | `2025-01-01` |
| `end_date` | `text` | yes |  |  |  | _null_ |
| `created_by` | `text` | no |  |  |  | `admin@iqor.com` |
| `created_at` | `timestamp without time zone` | no | `now()` |  |  | `2026-07-24T11:58:52.490Z` |
| `updated_at` | `timestamp without time zone` | no | `now()` |  |  | `2026-07-24T11:58:52.490Z` |

## role_users

**Rows:** 9

| Column | Type | Nullable | Default | Key | Description | Sample |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `text` | no |  | PK |  | `ru-001` |
| `role_id` | `text` | no |  | FK → [`recruitment_roles.id`](#recruitment_roles) |  | `role-001` |
| `domain_id` | `text` | no |  |  |  | `iqor.sarah.chen` |
| `job_title` | `text` | yes |  |  |  | `Recruiter I` |
| `work_location` | `text` | yes |  |  |  | `Philippines · Clark 01` |
| `created_at` | `timestamp without time zone` | no | `now()` |  |  | `2026-07-24T11:58:52.493Z` |

## salary_calculator_config

**Rows:** 2

| Column | Type | Nullable | Default | Key | Description | Sample |
| --- | --- | --- | --- | --- | --- | --- |
| `id` | `text` | no |  | PK |  | `scc-ind` |
| `geo_code` | `text` | no |  |  |  | `IND` |
| `engine_type` | `text` | no |  |  |  | `CTC` |
| `config` | `jsonb` | no |  |  |  | `{"esic":{"grossThreshold":21000,"employeeRatePct":0.75,"employerRatePct":3.25…` |
| `updated_by` | `text` | yes |  |  |  | `seed` |
| `created_at` | `timestamp without time zone` | no | `now()` |  |  | `2026-07-10T16:46:39.194Z` |
| `updated_at` | `timestamp without time zone` | no | `now()` |  |  | `2026-07-10T16:46:39.194Z` |
