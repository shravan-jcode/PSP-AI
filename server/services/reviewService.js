// services/reviewService.js  -  AI feature 2: multimodal practical evidence reviewer
import { generateJson } from './aiService.js';
import { buildDocumentParts } from './documentService.js';
import { REVIEW_SYSTEM } from './prompts.js';
import { normalizeReview, buildAnalysis } from '../validators/aiValidators.js';
import { AIError } from '../utils/AIError.js';

/**
 * Check a student's file against the teacher-confirmed criteria.
 * The result is advisory: it never changes the submission's status.
 */
export const reviewSubmission = async ({ submission, task }) => {
    const criteria = task.criteria.map((c) => c.toObject?.() ?? c);

    // Only criteria marked "ai_assisted" are sent to the model
    const reviewed = criteria
        .map((c, index) => ({ index, title: c.title, required: c.required, description: c.description, evidenceTypes: c.evidenceTypes }))
        .filter((_, index) => criteria[index].assessmentMode !== 'manual');

    if (reviewed.length === 0) {
        throw new AIError('Every criterion of this practical is set to manual checking, so there is nothing for the AI to assess.', 400);
    }

    const doc = await buildDocumentParts(
        submission.cloudinaryFile.url,
        `${submission.subjectName} - Practical ${submission.practicalNumber}`
    );

    const criteriaText = reviewed
        .map(
            (c, i) =>
                `${i}. ${c.title}${c.required ? ' (required)' : ' (optional)'}\n   Expected: ${c.description || 'n/a'}\n   Evidence types: ${(c.evidenceTypes || []).join(', ')}`
        )
        .join('\n');

    const parts = [
        {
            text:
                `<practical_details>\nPractical ${task.number}: ${task.title}\nAim: ${task.aim}\nInstructions: ${task.instructions || '(none)'}\n</practical_details>\n\n` +
                `<criteria>\n${criteriaText}\n</criteria>`,
        },
        ...doc.parts,
        { text: 'Review the attached submission against every numbered criterion and answer with JSON.' },
    ];

    const { data, model } = await generateJson({ systemInstruction: REVIEW_SYSTEM, parts, temperature: 0.1 });

    const review = normalizeReview(data, reviewed);
    const analysis = buildAnalysis({ review, criteria });

    return {
        ...analysis,
        model,
        criteriaVersion: task.criteriaVersion,
        inputType: doc.type,
        analyzedAt: new Date(),
    };
};
