// validators/aiValidators.js
// Everything the AI returns is untrusted text. These functions turn it into the
// exact shape the app expects (or throw) before anything is shown or saved.
import { AIError } from '../utils/AIError.js';

export const EVIDENCE_TYPES = ['text', 'code', 'output', 'image', 'table', 'diagram'];
export const ASSESSMENT_MODES = ['ai_assisted', 'manual'];
export const FINDINGS = ['appears_satisfied', 'partially_satisfied', 'not_found', 'unclear'];
export const CONFIDENCE = ['low', 'medium', 'high'];

export const MAX_CRITERIA = 15;

const clean = (value, max) => {
    if (typeof value !== 'string') return '';
    return value.replace(/\s+/g, ' ').trim().slice(0, max);
};

const cleanMultiline = (value, max) => {
    if (typeof value !== 'string') return '';
    return value.replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').trim().slice(0, max);
};

const toBool = (value, fallback) => (typeof value === 'boolean' ? value : fallback);

// Used for BOTH AI proposals and criteria that the teacher edits and confirms.
// `strict` (teacher save) throws on bad input; otherwise bad rows are dropped.
export const normalizeCriteria = (raw, { strict = false } = {}) => {
    if (!Array.isArray(raw)) {
        throw new AIError('The checklist must be a list of criteria.', strict ? 400 : 502);
    }

    const out = [];
    for (const item of raw) {
        const title = clean(item?.title, 160);
        if (!title) {
            if (strict) throw new AIError('Every criterion needs a title.', 400);
            continue;
        }

        const evidence = Array.isArray(item?.evidenceTypes)
            ? [...new Set(item.evidenceTypes.map((e) => String(e).toLowerCase()).filter((e) => EVIDENCE_TYPES.includes(e)))]
            : [];

        out.push({
            ...(item?._id && /^[a-f\d]{24}$/i.test(String(item._id)) ? { _id: String(item._id) } : {}),
            title,
            description: clean(item?.description, 500),
            required: toBool(item?.required, true),
            evidenceTypes: evidence.length ? evidence : ['text'],
            assessmentMode: ASSESSMENT_MODES.includes(item?.assessmentMode) ? item.assessmentMode : 'ai_assisted',
        });
    }

    if (out.length === 0) {
        throw new AIError(
            strict ? 'Add at least one criterion before confirming the checklist.' : 'The AI did not return any usable criteria. Please try again.',
            strict ? 400 : 502
        );
    }
    if (out.length > MAX_CRITERIA) {
        if (strict) throw new AIError(`A checklist can have at most ${MAX_CRITERIA} criteria.`, 400);
        return out.slice(0, MAX_CRITERIA);
    }
    return out;
};

// AI output for "propose a checklist": { criteria: [...] }
export const normalizeChecklistProposal = (raw) => normalizeCriteria(raw?.criteria);

// AI output for the evidence review. `reviewed` is the list of criteria that were
// sent to the model, each as { index, title, required } where `index` is the
// position in the practical's FULL criteria list.
export const normalizeReview = (raw, reviewed) => {
    if (!raw || !Array.isArray(raw.results)) {
        throw new AIError('The AI answer was not in the expected format. Please try again.');
    }

    const byIndex = new Map();
    raw.results.forEach((r, position) => {
        // The model numbers criteria 0..n-1 in the order they were sent
        const asked = Number.isInteger(r?.criterionIndex) ? r.criterionIndex : position;
        const target = reviewed[asked];
        if (!target || byIndex.has(target.index)) return;

        const finding = FINDINGS.includes(r?.finding) ? r.finding : 'unclear';
        const confidence = CONFIDENCE.includes(r?.confidence) ? r.confidence : 'low';

        const evidence = Array.isArray(r?.evidence)
            ? r.evidence.slice(0, 5).map((e) => ({
                  page: Number.isInteger(e?.page) && e.page > 0 ? e.page : null,
                  description: clean(e?.description, 240),
              })).filter((e) => e.description)
            : [];

        byIndex.set(target.index, {
            criterionIndex: target.index,
            criterion: target.title,
            required: target.required,
            finding,
            explanation: clean(r?.explanation, 700) || 'No explanation was given.',
            evidence,
            confidence,
        });
    });

    // Any criterion the model skipped is reported as unclear, never silently dropped
    reviewed.forEach((c) => {
        if (!byIndex.has(c.index)) {
            byIndex.set(c.index, {
                criterionIndex: c.index,
                criterion: c.title,
                required: c.required,
                finding: 'unclear',
                explanation: 'The AI did not report on this criterion. Please check it manually.',
                evidence: [],
                confidence: 'low',
            });
        }
    });

    return {
        results: [...byIndex.values()],
        overallSummary: clean(raw.overallSummary, 900) || 'No summary was given.',
        modelFlagged: raw.requiresTeacherAttention === true,
    };
};

// Combine AI results with manual-only criteria, keep the original criteria order,
// and decide whether the teacher should look closely.
export const buildAnalysis = ({ review, criteria }) => {
    const results = criteria.map((c, index) => {
        const aiResult = review.results.find((r) => r.criterionIndex === index);
        if (aiResult) return aiResult;
        return {
            criterionIndex: index,
            criterion: c.title,
            required: c.required,
            finding: 'manual_check',
            explanation: 'This criterion is set to manual checking, so the AI did not assess it.',
            evidence: [],
            confidence: null,
        };
    });

    const computedFlag = results.some(
        (r) =>
            r.finding !== 'manual_check' &&
            ((r.required && r.finding !== 'appears_satisfied') || r.confidence === 'low' || r.finding === 'unclear')
    );

    return {
        results,
        overallSummary: review.overallSummary,
        requiresTeacherAttention: review.modelFlagged || computedFlag,
    };
};

export const normalizeFeedback = (raw) => {
    const text = cleanMultiline(raw?.feedback, 1800);
    if (!text) throw new AIError('The AI did not return any feedback text. Please try again.');
    return text;
};
