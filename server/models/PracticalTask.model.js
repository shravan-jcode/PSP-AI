// models/PracticalTask.model.js
// A practical that the TEACHER defines for a subject (Practical 1, Practical 2 ...).
// Students pick from these instead of typing a practical number themselves, so
// every student's submissions line up and the data stays consistent.
import mongoose from 'mongoose';

const criterionSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true, maxlength: 160 },
        description: { type: String, trim: true, maxlength: 500, default: '' },
        required: { type: Boolean, default: true },
        evidenceTypes: [{ type: String }],
        // 'ai_assisted' = Gemini looks at it, 'manual' = only the teacher checks it
        assessmentMode: { type: String, enum: ['ai_assisted', 'manual'], default: 'ai_assisted' },
    },
    { _id: true }
);

const referenceFileSchema = new mongoose.Schema({
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    originalName: { type: String, default: '' },
}, { _id: false });

const practicalTaskSchema = new mongoose.Schema(
    {
        class: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
        // _id of the subject inside the class
        subjectId: { type: mongoose.Schema.Types.ObjectId, required: true },
        teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

        number: { type: Number, required: [true, 'Practical number is required.'], min: 1, max: 99 },
        title: { type: String, required: [true, 'Practical title is required.'], trim: true, maxlength: 150 },
        aim: { type: String, required: [true, 'Aim is required.'], trim: true, maxlength: 1500 },
        instructions: { type: String, trim: true, maxlength: 6000, default: '' },
        deadline: { type: Date, default: null },

        // Optional manual / reference document uploaded by the teacher
        referenceFile: {
            url: String,
            publicId: String,
            originalName: String,
        },
        referenceFiles: { type: [referenceFileSchema], default: [] },

        // AI-proposed (or manually written) checklist. Only teacher-confirmed
        // criteria are used for reviews.
        criteria: [criterionSchema],
        criteriaConfirmed: { type: Boolean, default: false },
        criteriaVersion: { type: Number, default: 0 },
        criteriaConfirmedAt: { type: Date, default: null },
    },
    { timestamps: true }
);

practicalTaskSchema.index({ class: 1, subjectId: 1, number: 1 }, { unique: true });

const PracticalTask = mongoose.model('PracticalTask', practicalTaskSchema);
export default PracticalTask;
