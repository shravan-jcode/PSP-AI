// src/features/auth/session.js
// Start / end a session and wipe cached API data so one user's data is never
// shown to the next person who logs in on the same browser.
import { setUser, clearUser } from './authSlice';
import { studentApi } from '../student/studentApi';
import { teacherApi } from '../teacher/teacherApi';

const resetCachedData = (dispatch) => {
    dispatch(studentApi.util.resetApiState());
    dispatch(teacherApi.util.resetApiState());
};

export const startSession = (user) => (dispatch) => {
    resetCachedData(dispatch);
    dispatch(setUser(user));
};

export const endSession = () => (dispatch) => {
    resetCachedData(dispatch);
    dispatch(clearUser());
};
