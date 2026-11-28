import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { ApiError, fetchCredentials, type CredentialsResponse, type DataSource } from "../api/credentialsApi";
import type { Credential } from "../types";

export type LoadStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

export interface CredentialsState {
    items: Credential[];
    status: LoadStatus;
    error: string | null;
    source: DataSource | null;
    cachedAt: string | null;
}

export const initialState: CredentialsState = {
    items: [],
    status: 'idle',
    error: null,
    source: null,
    cachedAt: null,
};

export const loadCredentials = createAsyncThunk< CredentialsResponse, void, { rejectValue: string} >(
    'credentials/load',
    async(_, { signal, rejectWithValue }) => {
        try {
            return await fetchCredentials(signal);
        } catch(err) {
            const message = err instanceof ApiError ? err.message : 'Something went wrong while loading your credentials.';
            return rejectWithValue(message);
        }
    },
    {
        // Don't start a second request while one is already in flight.
        condition: (_, { getState }) => {
            const { credentials } = getState() as { credentials: CredentialsState };
            return credentials.status !== 'loading';
        },
    },
);

const credentialsSlice = createSlice({
    name: 'credentials',
    initialState,
    reducers: {
        /** e.g. on logout: wipe identity data from memory. */
        clearCredentials: () => initialState,
    },
    extraReducers: (builder) => {
        builder
            .addCase(loadCredentials.pending, (state) => {
                state.status = 'loading';
                state.error = null;
            })
            .addCase(loadCredentials.fulfilled, (state, action) => {
                state.status = 'succeeded';
                state.items = action.payload.credentials;
                state.source = action.payload.source;
                state.cachedAt = action.payload.cachedAt;
            })
            .addCase(loadCredentials.rejected, (state, action) => {
                state.status = 'failed';
                state.error = action.payload ?? 'Something went wrong while loading your credentials.';
            });
    },
});

export const { clearCredentials } = credentialsSlice.actions;
export default credentialsSlice.reducer;

// Selectors
type WithCredentials = { credentials: CredentialsState };
export const selectCredentials = (s: WithCredentials) => 
s.credentials.items;
export const selectCredentialsStatus = (s: WithCredentials) =>
s.credentials.status;
export const selectCredentialsError = (s: WithCredentials) =>
s.credentials.error;
// Return primitives (not a new object) so useSelector doesn't re-render needlessly.
export const selectDataSource = (s: WithCredentials) =>
s.credentials.source;
export const selectCachedAt = (s: WithCredentials) =>
s.credentials.cachedAt;