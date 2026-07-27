-- Merge DEV -> PROD (most-recent-updated_at wins)
-- Generated 2026-05-27T15:38:19.639Z
--
-- DESTRUCTIVE. Run against PRODUCTION only, via the Replit Database tab
-- (Environment = production) -> SQL Runner, OR with psql against the
-- production DATABASE_URL.
--
-- Contents:
--   * UPDATE 1 requisition where DEV has the newer updated_at: 56041
--
-- All other drifted rows (and the prod-only 56042..56045) flow in the
-- other direction -- see db-docs/merge-to-dev.sql.
--
-- Wrapped in a single transaction.

BEGIN;

-- 56041  (Operations Manager)
UPDATE requisitions SET
  client = '',
  job_title = 'Operations Manager',
  hiring_manager = 'michael.chen',
  requisition_owner = 'grace.garay',
  location = 'Fairview',
  number_of_openings = '1',
  candidates = '0',
  hired = '0',
  posting = 'E',
  posting_status = 'Not Posted',
  status = 'Pending Approval',
  requisition_type = 'Attrition Replacement',
  employee_class = 'Employee',
  labor_category = NULL,
  legal_entity = '5812',
  vertical = 'VT08',
  profit_center = '',
  functional_area = '',
  functional_sub_area = '',
  cost_center = '',
  target_hire_date = '2025-06-01',
  targeted_salary = '95000',
  work_in_office = 'Work in Office',
  is_hybrid = 'Yes',
  onsite_at_location = 'Yes',
  byod = 'No',
  work_shift = 'Evening Shift',
  trainer = 'david.park',
  language_requirements = 'English',
  competency_indicator = 'Leading Department (LD)',
  minimum_salary = '18000',
  mid_point_salary = '29000',
  maximum_salary = '40000',
  hiring_manager_team = 'Management Team A',
  primary_recruiter = 'grace.garay',
  recruiting_team = 'Recruiting Team 1',
  primary_coordinator = 'grace.garay',
  coordinator_team = 'Onboarding Specialists',
  tier = 'Tier 3',
  final_approval_date = '',
  close_date = '',
  last_updated_date = '',
  is_email_needed = 'Yes',
  is_training_in_office = 'Yes',
  will_have_direct_reports = 'Yes',
  relocation_assistance = '',
  immigration_assistance = '',
  travel_required = '',
  is_call_phone_needed = '',
  is_laptop_needed = '',
  is_ops_interview_required = '',
  training_start_date = '',
  training_end_date = '',
  program_requires_nesting = '',
  comments = ARRAY[]::text[],
  approvals = ARRAY['[object Object]','[object Object]','[object Object]']::text[],
  job_posting_header = NULL,
  job_posting_description = NULL,
  job_posting_content = NULL,
  department = NULL,
  region = NULL,
  work_location = 'PHMM01',
  employment_type = NULL,
  target_start_date = NULL,
  salary_range_min = NULL,
  salary_range_max = NULL,
  currency = 'USD',
  job_description = NULL,
  required_skills = NULL,
  preferred_skills = NULL,
  training_required = FALSE,
  training_duration = NULL,
  equipment_needed = FALSE,
  equipment_list = NULL,
  travel_percentage = NULL,
  current_approver = NULL,
  approval_history = NULL,
  created_by = NULL,
  created_date = NULL,
  requisition_category = 'Exempt',
  is_confidential = FALSE,
  confidential_level = NULL,
  confidential_link = NULL,
  confidential_link_id = NULL,
  priority = NULL,
  notes = NULL,
  job_posting_link_id = NULL,
  job_posting_city = NULL,
  job_posting_state = NULL,
  job_posting_country = NULL,
  job_posting_type = NULL,
  job_posting_start_date = NULL,
  job_posting_end_date = NULL,
  internal_posting_start_date = NULL,
  internal_posting_end_date = NULL,
  external_posting_start_date = NULL,
  external_posting_end_date = NULL,
  job_posting_history = ARRAY[]::text[],
  nesting_start_date = '',
  nesting_end_date = '',
  approval_interactions = ARRAY[]::text[],
  deleted_at = NULL,
  has_both_posting_types = FALSE
WHERE requisition_id = '56041';

-- Verify.
SELECT requisition_id, job_title, status, posting_status, has_both_posting_types
  FROM requisitions
 WHERE requisition_id = '56041';

COMMIT;
