// services/feedbackService.js  -  AI feature 3: feedback and correction assistant
import { generateJson } from './aiService.js';
import { FEEDBACK_SYSTEM } from './prompts.js';
import { normalizeFeedback } from '../validators/aiValidators.js';
import { AIError } from '../utils/AIError.js';

const FINDING_LABEL = {
    appears_satisfied: 'appears satisfied',
    partially_satisfied: 'partially satisfied',
    not_found: 'not found',
    unclear: 'unclear',
    manual_check: 'teacher checks manually',
};

/**
 * Draft a short, constructive comment for the student. The draft is only
 * returned to the teacher - it is never sent or saved automatically.
 */
export const draftFeedback = async ({ submission, task, analysis, teacherNote, decision }) => {
    if (!analysis && !teacherNote?.trim()) {
        throw new AIError('Run the AI review first, or type a short note about what you noticed, so there is something to base the draft on.', 400);
    }

    const firstName = (submission.student?.name || 'Student').split(' ')[0];

    const criteriaLines = task
        ? task.criteria.map((c, i) => `${i + 1}. ${c.title}${c.required ? ' (required)' : ' (optional)'}`).join('\n')
        : '(no confirmed criteria)';

    const findingLines = analysis
        ? analysis.results
              .map(
                  (r) =>
                      `- ${r.criterion}: ${FINDING_LABEL[r.finding] || r.finding}` +
                      `${r.confidence ? ` (confidence: ${r.confidence})` : ''}. ${r.explanation}`
              )
              .join('\n')
        : '(no AI findings)';

    const text = [
        `Student first name: ${firstName}`,
        `Practical ${submission.practicalNumber}${submission.practicalTitle ? ` - ${submission.practicalTitle}` : ''} (${submission.subjectName})`,
        task ? `Aim: ${task.aim}` : '',
        `Intended decision: ${decision === 'approve' ? 'approve' : decision === 'revision' ? 'ask for corrections' : 'not decided yet'}`,
        `<criteria>\n${criteriaLines}\n</criteria>`,
        `AI findings (advisory):\n${findingLines}`,
        `<teacher_note>\n${(teacherNote || '').slice(0, 1000) || '(none)'}\n</teacher_note>`,
        'Write the feedback draft now as JSON.',
    ]
        .filter(Boolean)
        .join('\n\n');

    const { data, model } = await generateJson({
        systemInstruction: FEEDBACK_SYSTEM,
        parts: [{ text }],
        temperature: 0.4,
        maxOutputTokens: 2048,
    });

    return { draft: normalizeFeedback(data), model };
};
