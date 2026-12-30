// Turns an RTK Query error into a message a person can act on.
export const getErrorMessage = (error, fallback = 'Something went wrong.') => {
  if (!error) return '';
  if (error.status === 'FETCH_ERROR') {
    return 'Cannot reach the server. Make sure the backend is running (npm run dev in the server folder).';
  }
  return error.data?.message || fallback;
};
