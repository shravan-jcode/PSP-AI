// src/features/auth/authSlice.js
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
    user: null,
    isAuthenticated: false,
    // false until the first "who am I?" request has finished, so protected
    // routes never redirect to /login while the session is still being restored
    initialized: false,
};

const authSlice = createSlice({
    name: 'auth',
    initialState,
    reducers: {
        setUser: (state, action) => {
            state.user = action.payload;
            state.isAuthenticated = true;
            state.initialized = true;
        },
        clearUser: (state) => {
            state.user = null;
            state.isAuthenticated = false;
            state.initialized = true;
        },
    },
});

export const { setUser, clearUser } = authSlice.actions;
export default authSlice.reducer;
