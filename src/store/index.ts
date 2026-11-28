import { combineReducers, configureStore } from "@reduxjs/toolkit";
import credentialsReducer from './credentialsSlice';

const rootReducer = combineReducers({
    credentials: credentialsReducer,
});

export type RootState = ReturnType<typeof rootReducer>;

/** A factory, so every test can get a fresh, isolated store. */
export function makeStore(preloadedState?: Partial<RootState>) {
    return configureStore({ reducer: rootReducer, preloadedState });
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];