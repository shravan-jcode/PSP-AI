// services/checklistService.js  -  AI feature 1: practical-specific requirement builder
import { generateJson, getChecklistModelList } from './aiService.js';
import { buildDocumentParts } from './documentService.js';
import { CHECKLIST_SYSTEM } from './prompts.js';
import { normalizeChecklistProposal } from '../validators/aiValidators.js';
import { AIError } from '../utils/AIError.js';

const xml = (tag, text) => `<${tag}>\n${(text || '').replace(/<\/?practical_details>/gi, '')}\n</${tag}>`;

/**
 * Propose criteria for a practical. Nothing is saved - the teacher edits the
 * proposal and confirms it separately.
 */
export const generateChecklist = async ({ task, subjectName, useManual }) => {
    const details = [
        `Subject: ${subjectName}`,
        `Practical ${task.number}: ${task.title}`,
        `Aim: ${task.aim}`,
        `Instructions: ${task.instructions || '(none given)'}`,
    ].join('\n');

    const parts = [{ text: xml('practical_details', details) }];

    let usedManual = false;
    if (useManual) {
        const references = [
            ...(task.referenceFile?.url ? [task.referenceFile] : []),
            ...(task.referenceFiles || []),
        ].slice(0, 5);
        if (references.length === 0) {
            throw new AIError('Upload a manual first, or untick "use the manual".', 400);
        }
        const documents = await Promise.all(references.map((reference) =>
            buildDocumentParts(reference.url, reference.originalName || 'manual')
        ));
        for (let index = 0; index < references.length; index += 1) {
            const reference = references[index];
            parts.push({ text: `Reference material: ${reference.originalName || 'manual'}` }, ...documents[index].parts);
        }
        usedManual = true;
    }

    parts.push({ text: 'Propose the checklist now as JSON.' });

    const { data, model } = await generateJson({
        systemInstruction: CHECKLIST_SYSTEM,
        parts,
        temperature: 0.3,
        maxOutputTokens: 2048,
        models: getChecklistModelList(),
        timeoutMs: 40_000,
        jsonAttempts: 1,
    });
    return { criteria: normalizeChecklistProposal(data), model, usedManual };
};
