import { Router, type IRouter } from "express";
import OpenAI from "openai";

const router: IRouter = Router();

type PromptVariant = "general" | "entry_level" | "technical";

const escapeHtml = (s: string): string =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const titleVariants = (jobTitle: string) => {
  const safe = escapeHtml(jobTitle);
  const lower = safe.toLowerCase();
  return { safe, lower };
};

const buildSectionedPosting = (
  jobTitle: string,
  variant: PromptVariant,
): string => {
  const { safe, lower } = titleVariants(jobTitle || "Position");

  const blocks: { summary: string; resp: string[]; skills: string[]; education: string; physical: string } = (() => {
    if (variant === "entry_level") {
      return {
        summary: `We're hiring a ${safe} to be the friendly first point of contact for our customers. In this entry-level role you'll handle calls, chats, and emails, resolve everyday questions, and make sure every customer leaves the interaction satisfied. No prior contact-center experience is required — we provide full paid training.`,
        resp: [
          `Answer inbound customer inquiries promptly and courteously through phone, chat, and email.`,
          `Identify customer needs, troubleshoot common issues, and resolve them on the first contact whenever possible.`,
          `Accurately log every interaction in the customer-management system and follow up on open cases.`,
          `Meet daily targets for quality, attendance, average handle time, and customer satisfaction.`,
          `Escalate complex issues to a senior agent or supervisor with clear context.`,
        ],
        skills: [
          `Excellent verbal and written communication, with a friendly and patient tone.`,
          `Active-listening and empathy when working with frustrated or confused customers.`,
          `Basic computer literacy: typing 30+ WPM and comfort navigating multiple browser tabs and applications.`,
          `Reliability and punctuality — adherence to a fixed schedule is essential.`,
          `Willingness to learn product knowledge and follow standard operating procedures.`,
        ],
        education: `High school diploma, GED, or equivalent. Any prior customer-service, retail, or food-service experience is a plus but not required.`,
        physical: `Ability to sit at a desk and use a computer headset for extended periods (typically 8-hour shifts with scheduled breaks). Reliable high-speed internet is required for any work-at-home component. Must be able to work the assigned shift, which may include evenings, weekends, or holidays.`,
      };
    }
    if (variant === "technical") {
      return {
        summary: `We are looking for an experienced ${safe} to join our technology team. You'll be responsible for designing, building, and maintaining production systems that directly impact business operations. The ideal candidate combines deep technical expertise with strong collaboration and communication skills, and can own initiatives end-to-end in a fast-moving environment.`,
        resp: [
          `Design, develop, test, and deploy production-grade solutions aligned with the ${lower} discipline.`,
          `Own the full software development life cycle for assigned features: requirements, architecture, implementation, testing, deployment, and monitoring.`,
          `Conduct code and design reviews, and mentor junior engineers on best practices.`,
          `Diagnose and resolve complex production issues, including on-call rotation and post-incident reviews.`,
          `Partner with product, operations, and security stakeholders to translate business requirements into technical roadmaps.`,
          `Continuously evaluate and adopt new tools, frameworks, and patterns to improve reliability, performance, and developer productivity.`,
        ],
        skills: [
          `Strong programming fundamentals and proficiency with the languages and frameworks relevant to the ${lower} role.`,
          `Hands-on experience with cloud platforms (AWS / Azure / GCP), CI/CD pipelines, containerization, and observability tooling.`,
          `Solid understanding of data structures, system design, security, and performance optimization.`,
          `Experience with version control (Git), agile methodologies, and writing automated tests.`,
          `Excellent problem-solving, written documentation, and cross-functional communication skills.`,
        ],
        education: `Bachelor's degree in Computer Science, Engineering, or a related field — or equivalent professional experience. 4+ years in a comparable technical role; relevant certifications (cloud, security, or domain-specific) are highly valued.`,
        physical: `Primarily a desk-based role with extended use of a computer. Hybrid or remote arrangements are available depending on site policy; participation in periodic on-call rotations and occasional after-hours deployments is required. Reliable high-speed internet and a quiet, ergonomic home workspace are required for any remote work.`,
      };
    }
    return {
      summary: `We are seeking a qualified ${safe} to join our team. In this role you will deliver on the day-to-day responsibilities of the position, partner with cross-functional stakeholders, and help drive measurable outcomes that support the organization's goals. The ideal candidate is professional, results-oriented, and comfortable working in a structured corporate environment.`,
      resp: [
        `Perform the core duties of the ${lower} role to the standards defined by the department.`,
        `Collaborate with team members and cross-functional partners to plan, execute, and deliver assigned initiatives on time.`,
        `Maintain accurate records, reports, and documentation in the systems of record.`,
        `Identify opportunities for process improvement and contribute to continuous-improvement initiatives.`,
        `Support team and departmental goals, and complete other related duties as assigned by leadership.`,
      ],
      skills: [
        `Demonstrated experience performing similar work, with a track record of meeting or exceeding goals.`,
        `Strong written and verbal communication skills, with the ability to present information clearly to varied audiences.`,
        `Solid organizational, time-management, and analytical skills with attention to detail.`,
        `Proficiency with standard office productivity tools (e.g., Microsoft Office / Google Workspace) and the systems used in the discipline.`,
        `Ability to work both independently and collaboratively, and to adapt priorities in a changing environment.`,
      ],
      education: `Bachelor's degree in a related field, or an equivalent combination of education and experience. Relevant industry certifications are a plus.`,
      physical: `Primarily a desk-based role with extended periods of sitting and computer use in an office or hybrid environment. Occasional travel between sites may be required. Must be able to work the assigned schedule and meet the standard attendance expectations of the role.`,
    };
  })();

  const li = (items: string[]): string =>
    items.map((i) => `<li>${i}</li>`).join("");

  return (
    `<h3 style="color:var(--navy-800);">Job Summary</h3><p>${blocks.summary}</p>` +
    `<h3 style="color:var(--navy-800);">Responsibilities</h3><ul>${li(blocks.resp)}</ul>` +
    `<h3 style="color:var(--navy-800);">Skills Requirements</h3><ul>${li(blocks.skills)}</ul>` +
    `<h3 style="color:var(--navy-800);">Education Requirements</h3><p>${blocks.education}</p>` +
    `<h3 style="color:var(--navy-800);">Physical Requirements</h3><p>${blocks.physical}</p>`
  );
};

const generateJobPostingFallback = (jobTitle: string, requisitionData?: any): string => {
  const dept = requisitionData?.department || "Operations";
  const loc = requisitionData?.location || "TBD";
  const shift = requisitionData?.shift || "";
  const openings = requisitionData?.openings || "1";
  const salary = requisitionData?.salaryRange || "";

  return `
<h2>${jobTitle}</h2>

<p><strong>Department:</strong> ${dept}</p>
<p><strong>Location:</strong> ${loc}</p>
${shift ? `<p><strong>Shift:</strong> ${shift}</p>` : ""}
${salary ? `<p><strong>Salary Range:</strong> ${salary}</p>` : ""}
<p><strong>Number of Openings:</strong> ${openings}</p>

<h3>About the Role</h3>
<p>We are looking for a talented ${jobTitle} to join our ${dept} team.</p>
  `.trim();
};

// ---------------------------------------------------------------------------
// OpenAI client (lazy, singleton). Falls back to the deterministic stubs above
// when OPENAI_API_KEY is missing or a call fails so the UI never hard-breaks.
// ---------------------------------------------------------------------------

let openaiClient: OpenAI | null = null;
const getOpenAI = (): OpenAI | null => {
  if (openaiClient) return openaiClient;
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;
  openaiClient = new OpenAI({ apiKey: key });
  return openaiClient;
};

const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

const stripCodeFences = (text: string): string => {
  let out = text.trim();
  // Strip ```html ... ``` or ``` ... ``` wrappers the model occasionally adds.
  const fence = out.match(/^```(?:html|markdown|md)?\s*\n?([\s\S]*?)\n?```$/i);
  if (fence) out = fence[1].trim();
  return out;
};

const callOpenAI = async (
  systemPrompt: string,
  userPrompt: string,
): Promise<string | null> => {
  const client = getOpenAI();
  if (!client) return null;
  try {
    const completion = await client.chat.completions.create({
      model: OPENAI_MODEL,
      temperature: 0.7,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });
    const text = completion.choices?.[0]?.message?.content ?? "";
    return stripCodeFences(text);
  } catch (err) {
    console.error("OpenAI call failed:", err);
    return null;
  }
};

const SYSTEM_PROMPT_BASE =
  "You are the iQor AI writing assistant for recruiters editing job postings. " +
  "Always respond with clean, semantic HTML (use <h2>, <h3>, <p>, <ul>, <li>, <strong>, <em> as appropriate). " +
  "Do not include <html>, <head>, <body>, <style>, <script>, or Markdown code fences in your output. " +
  "Do not add any preamble, commentary, or explanation — return only the requested content.";

const SYSTEM_PROMPT_REWRITE =
  "You are the iQor AI writing assistant. Rewrite the supplied snippet exactly as instructed. " +
  "Return ONLY the rewritten text as clean inline HTML (use <p>, <ul>, <li>, <strong>, <em> as appropriate). " +
  "Do not wrap in <html>, <body>, code fences, or add commentary. Preserve the original meaning unless told otherwise.";

const buildRequisitionContext = (requisitionData?: any, jobTitle?: string, postingType?: string): string => {
  if (!requisitionData && !jobTitle) return "";
  const r = requisitionData || {};
  const lines: string[] = [];
  if (jobTitle || r.jobTitle) lines.push(`Job Title: ${jobTitle || r.jobTitle}`);
  if (r.requisitionType) lines.push(`Requisition Type: ${r.requisitionType}`);
  if (postingType) lines.push(`Posting Audience: ${postingType}`);
  if (r.workLocation || r.location) lines.push(`Location: ${r.workLocation || r.location}`);
  if (r.country) lines.push(`Country: ${r.country}`);
  if (r.workShift) lines.push(`Shift: ${r.workShift}`);
  if (r.employeeClass) lines.push(`Employee Class: ${r.employeeClass}`);
  if (r.numberOfOpenings) lines.push(`Openings: ${r.numberOfOpenings}`);
  if (r.targetedSalary || r.minimumSalary || r.maximumSalary) {
    lines.push(
      `Salary: targeted=${r.targetedSalary || "n/a"}, min=${r.minimumSalary || "n/a"}, max=${r.maximumSalary || "n/a"}`,
    );
  }
  if (r.languageRequirements) lines.push(`Language: ${r.languageRequirements}`);
  if (!lines.length) return "";
  return `Requisition context:\n${lines.join("\n")}\n\n`;
};

router.post("/ai/job-posting-assist", async (req, res) => {
  try {
    const { action, content, jobTitle, requisitionData, customPrompt, promptVariant, postingType } = req.body;

    if (!action) {
      res.status(400).json({ error: "Action is required" });
      return;
    }

    const ctx = buildRequisitionContext(requisitionData, jobTitle, postingType);
    let aiResult: string | null = null;
    let fallback = "";

    switch (action) {
      case "generate_full":
      case "generate": {
        const variant: PromptVariant =
          promptVariant === "entry_level" || promptVariant === "technical"
            ? promptVariant
            : "general";
        fallback = buildSectionedPosting(jobTitle || "Position", variant);
        const variantHint =
          variant === "entry_level"
            ? "This is an entry-level / agent-hourly position; keep language simple and welcoming."
            : variant === "technical"
            ? "This is a technical / engineering role; use precise, professional language."
            : "Use a professional corporate tone suitable for the role.";
        const userPrompt =
          `${ctx}${variantHint}\n\n` +
          `Write a complete job posting for the role above. ` +
          `Include these sections in this order, each wrapped in <h3> headings: ` +
          `Job Summary (1 paragraph), Responsibilities (5-6 <li> items), Skills Requirements (5-6 <li> items), ` +
          `Education Requirements (1 paragraph), Physical Requirements (1 paragraph).`;
        aiResult = await callOpenAI(SYSTEM_PROMPT_BASE, userPrompt);
        break;
      }

      case "improve": {
        fallback = content || generateJobPostingFallback(jobTitle || "Position", requisitionData);
        const userPrompt =
          `${ctx}Improve the following job posting. Tighten the language, fix grammar, ` +
          `make it more compelling, and keep the same HTML structure. Return only the improved HTML.\n\n` +
          `Current posting:\n${content || ""}`;
        aiResult = await callOpenAI(SYSTEM_PROMPT_BASE, userPrompt);
        break;
      }

      case "fix_grammar": {
        fallback = content || "";
        const userPrompt =
          `${ctx}Fix grammar, spelling, and punctuation in the following HTML. ` +
          `Preserve the meaning, tone, and HTML structure exactly. Return only the corrected HTML.\n\n${content || ""}`;
        aiResult = await callOpenAI(SYSTEM_PROMPT_BASE, userPrompt);
        break;
      }

      case "make_professional": {
        fallback = content || "";
        const userPrompt =
          `${ctx}Rewrite the following job posting in a polished, professional, corporate tone. ` +
          `Preserve the HTML structure. Return only the rewritten HTML.\n\n${content || ""}`;
        aiResult = await callOpenAI(SYSTEM_PROMPT_BASE, userPrompt);
        break;
      }

      case "make_engaging": {
        fallback = content || "";
        const userPrompt =
          `${ctx}Rewrite the following job posting to be more engaging and persuasive to candidates ` +
          `without exaggerating. Preserve the HTML structure. Return only the rewritten HTML.\n\n${content || ""}`;
        aiResult = await callOpenAI(SYSTEM_PROMPT_BASE, userPrompt);
        break;
      }

      case "make_inclusive": {
        fallback = (content || "")
          .replace(/\bhe\b/gi, "they")
          .replace(/\bshe\b/gi, "they")
          .replace(/\bhis\b/gi, "their")
          .replace(/\bher\b/gi, "their");
        const userPrompt =
          `${ctx}Rewrite the following job posting using inclusive, gender-neutral language. ` +
          `Remove any biased phrasing. Preserve the HTML structure. Return only the rewritten HTML.\n\n${content || ""}`;
        aiResult = await callOpenAI(SYSTEM_PROMPT_BASE, userPrompt);
        break;
      }

      case "summarize": {
        fallback = content || "";
        const userPrompt =
          `${ctx}Summarize the following job posting into a concise 2-3 sentence overview ` +
          `suitable for a job board preview. Return only the summary as a single <p>.\n\n${content || ""}`;
        aiResult = await callOpenAI(SYSTEM_PROMPT_BASE, userPrompt);
        break;
      }

      case "custom": {
        // Used by the Rewrite-with-AI popover (style menu + free-form chat) and
        // by the legacy AI prompt input. The client is responsible for framing
        // the instruction; we just pass it through to the model.
        fallback = content || "";
        const instruction = (customPrompt || "").toString();
        const userPrompt = ctx ? `${ctx}${instruction}` : instruction;
        aiResult = await callOpenAI(
          // Use the rewrite-flavored system prompt when the request includes a
          // quoted snippet (typical for the Rewrite popover); otherwise use the
          // general one. Either way the model is told to return clean HTML.
          /"""[\s\S]+"""|<[a-z]/i.test(instruction) ? SYSTEM_PROMPT_REWRITE : SYSTEM_PROMPT_BASE,
          userPrompt,
        );
        if (aiResult === null && !content) {
          fallback = generateJobPostingFallback(jobTitle || "Position", requisitionData);
        }
        break;
      }

      default:
        res.status(400).json({ error: `Unknown action: ${action}` });
        return;
    }

    const result = aiResult ?? fallback;
    res.json({ content: result, action, source: aiResult ? "openai" : "fallback" });
  } catch (error) {
    console.error("Error in AI job posting assist:", error);
    res.status(500).json({ error: "Failed to process AI request" });
  }
});

export default router;
