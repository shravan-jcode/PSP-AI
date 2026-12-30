// models/Practical.model.js  (one document = one student's submission of one practical)
import mongoose from 'mongoose';

const evidenceSchema = new mongoose.Schema(
    { page: { type: Number, default: null }, description: { type: String, default: '' } },
    { _id: false }
);

const aiResultSchema = new mongoose.Schema(
    {
        criterionIndex: Number,
        criterion: String,
        required: Boolean,
        // appears_satisfied | partially_satisfied | not_found | unclear | manual_check
        finding: String,
        explanation: String,
        evidence: [evidenceSchema],
        // low | medium | high  (an indicator of uncertainty, NOT a probability)
        confidence: String,
    },
    { _id: false }
);

// The latest AI evidence review. Advisory only - it never changes the status.
const aiAnalysisSchema = new mongoose.Schema(
    {
        results: [aiResultSchema],
        overallSummary: String,
        requiresTeacherAttention: Boolean,
        model: String,
        criteriaVersion: Number,
        inputType: String, // 'pdf' | 'docx'
        analyzedAt: Date,
    },
    { _id: false }
);

// Immutable snapshots keep earlier uploads and teacher decisions available
// after a student submits a corrected version.
const submissionVersionSchema = new mongoose.Schema({
    version: { type: Number, required: true },
    cloudinaryFile: {
        url: { type: String, required: true },
        publicId: { type: String, required: true },
    },
    submittedAt: { type: Date, required: true },
    status: { type: String, required: true },
    rejectionReason: { type: String, default: null },
    teacherComment: { type: String, default: null },
    reviewedAt: { type: Date, default: null },
    aiAnalysis: { type: aiAnalysisSchema, default: null },
}, { _id: false });

const practicalSchema = new mongoose.Schema({
    // Student who submitted the practical
    student: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    // The class this practical belongs to
    class: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Class',
        required: true,
    },
    // The _id of the subject inside the class (used for resubmitting)
    subjectId: {
        type: mongoose.Schema.Types.ObjectId,
    },
    // Subject for which the practical was submitted
    subjectName: {
        type: String,
        required: true,
        trim: true,
    },
    // The teacher-defined practical this submission belongs to.
    // (Older submissions made before this feature have no task.)
    task: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'PracticalTask',
        default: null,
    },
    // The practical number, e.g. "3" (taken from the teacher's practical)
    practicalNumber: {
        type: String,
        required: true,
        trim: true,
    },
    practicalTitle: {
        type: String,
        trim: true,
        default: '',
    },
    // The teacher currently assigned to check this practical
    teacherAssigned: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    // File storage details from Cloudinary
    cloudinaryFile: {
        url: { type: String, required: true },
        publicId: { type: String, required: true },
    },
    // Status tracking
    status: {
        type: String,
        enum: ['Pending', 'Approved', 'Rejected', 'Re-uploaded'],
        default: 'Pending',
    },
    // Reason required if the practical is rejected
    rejectionReason: {
        type: String,
        default: null,
    },
    // Optional comment the teacher leaves when approving
    teacherComment: {
        type: String,
        default: null,
    },
    reviewedAt: {
        type: Date,
        default: null,
    },
    // True if the file was uploaded after the practical's deadline (info only)
    isLate: {
        type: Boolean,
        default: false,
    },
    // Tracking for re-upload attempts
    submissionCount: {
        type: Number,
        default: 1,
    },
    latestSubmittedAt: { type: Date, default: Date.now },
    versions: { type: [submissionVersionSchema], default: [] },
    // Teacher-only. Never returned by any student endpoint.
    aiAnalysis: {
        type: aiAnalysisSchema,
        default: null,
        select: false,
    },
}, {
    timestamps: true,
});

practicalSchema.index({ student: 1, task: 1 });
practicalSchema.index({ teacherAssigned: 1, status: 1 });

const Practical = mongoose.model('Practical', practicalSchema);
export default Practical;
