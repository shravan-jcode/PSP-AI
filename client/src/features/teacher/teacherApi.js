// src/features/teacher/teacherApi.js
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { API_URL } from '../../lib/config';

export const teacherApi = createApi({
  reducerPath: 'teacherApi',
  baseQuery: fetchBaseQuery({
    baseUrl: `${API_URL}/api/teacher`,
    credentials: 'include',
  }),
  tagTypes: ['Classes', 'Submissions', 'Practicals'],
  endpoints: (builder) => ({
    // ---------- classes ----------
    getClasses: builder.query({
      query: () => '/classes',
      providesTags: ['Classes'],
      transformResponse: (response) => response.classes,
    }),

    getClassDetail: builder.query({
      query: (classId) => `/classes/${classId}`,
      providesTags: ['Classes'],
      transformResponse: (response) => response.class,
    }),

    getCompletionEligibility: builder.query({
      query: ({ classId, subjectId }) => `/classes/${classId}/subjects/${subjectId}/completion-reports`,
      providesTags: ['Classes'],
    }),

    issueCompletionReport: builder.mutation({
      query: ({ classId, subjectId, studentId }) => ({
        url: `/classes/${classId}/subjects/${subjectId}/completion-reports`,
        method: 'POST',
        body: { studentId },
      }),
      invalidatesTags: ['Classes'],
    }),

    revokeCompletionReport: builder.mutation({
      query: (reportId) => ({ url: `/completion-reports/${encodeURIComponent(reportId)}/revoke`, method: 'PATCH' }),
      invalidatesTags: ['Classes'],
    }),

    createClass: builder.mutation({
      query: (data) => ({
        url: '/classes',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Classes'],
    }),

    // ---------- teacher-defined practicals ----------
    getSubjectPracticals: builder.query({
      query: ({ classId, subjectId }) => `/classes/${classId}/subjects/${subjectId}/practicals`,
      providesTags: ['Practicals'],
    }),

    getPractical: builder.query({
      query: (id) => `/practical-tasks/${id}`,
      providesTags: ['Practicals'],
    }),

    getPracticalReport: builder.query({
      query: (id) => `/practical-tasks/${id}/report`,
      providesTags: ['Practicals', 'Classes'],
    }),

    createPractical: builder.mutation({
      query: (data) => ({ url: '/practical-tasks', method: 'POST', body: data }),
      invalidatesTags: ['Practicals'],
    }),

    updatePractical: builder.mutation({
      query: ({ id, data }) => ({ url: `/practical-tasks/${id}`, method: 'PUT', body: data }),
      invalidatesTags: ['Practicals'],
    }),

    deletePractical: builder.mutation({
      query: (id) => ({ url: `/practical-tasks/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Practicals'],
    }),

    uploadReference: builder.mutation({
      query: ({ id, formData }) => ({ url: `/practical-tasks/${id}/reference`, method: 'POST', body: formData }),
      invalidatesTags: ['Practicals'],
    }),

    removeReference: builder.mutation({
      query: ({ id, publicId }) => ({ url: `/practical-tasks/${id}/reference`, method: 'DELETE', body: { publicId } }),
      invalidatesTags: ['Practicals'],
    }),

    confirmCriteria: builder.mutation({
      query: ({ id, criteria }) => ({ url: `/practical-tasks/${id}/criteria`, method: 'PUT', body: { criteria } }),
      invalidatesTags: ['Practicals'],
    }),

    // ---------- AI (Gemini) ----------
    getAiStatus: builder.query({
      query: () => '/ai/status',
    }),

    suggestChecklist: builder.mutation({
      query: ({ id, useManual }) => ({ url: `/practical-tasks/${id}/ai/checklist`, method: 'POST', body: { useManual } }),
    }),

    runAiAnalysis: builder.mutation({
      query: (id) => ({ url: `/submissions/${id}/ai-analysis`, method: 'POST' }),
      invalidatesTags: ['Submissions'],
    }),

    draftFeedback: builder.mutation({
      query: ({ id, teacherNote, decision }) => ({
        url: `/submissions/${id}/feedback-draft`,
        method: 'POST',
        body: { teacherNote, decision },
      }),
    }),

    // ---------- submissions ----------
    getSubmissions: builder.query({
      query: () => '/submissions',
      providesTags: ['Submissions'],
    }),

    getSubmissionById: builder.query({
      query: (id) => `/submissions/${id}`,
      providesTags: ['Submissions'],
    }),

    checkPractical: builder.mutation({
      query: ({ practicalId, data }) => ({
        url: `/submissions/${practicalId}`,
        method: 'PUT',
        body: data,
      }),
      invalidatesTags: ['Submissions', 'Practicals'],
    }),

    getApprovedSubmissions: builder.query({
      query: () => '/approved-submissions',
      providesTags: ['Submissions'],
    }),
  }),
});

export const {
  useGetClassesQuery,
  useGetClassDetailQuery,
  useGetCompletionEligibilityQuery,
  useIssueCompletionReportMutation,
  useRevokeCompletionReportMutation,
  useCreateClassMutation,
  useGetSubjectPracticalsQuery,
  useGetPracticalQuery,
  useGetPracticalReportQuery,
  useCreatePracticalMutation,
  useUpdatePracticalMutation,
  useDeletePracticalMutation,
  useUploadReferenceMutation,
  useRemoveReferenceMutation,
  useConfirmCriteriaMutation,
  useGetAiStatusQuery,
  useSuggestChecklistMutation,
  useRunAiAnalysisMutation,
  useDraftFeedbackMutation,
  useGetSubmissionsQuery,
  useGetSubmissionByIdQuery,
  useCheckPracticalMutation,
  useGetApprovedSubmissionsQuery,
} = teacherApi;
