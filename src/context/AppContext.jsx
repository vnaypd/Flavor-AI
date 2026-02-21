import { createContext, useContext, useReducer, useCallback, useEffect, useRef, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { sampleRecipes } from '../data/sampleRecipes';
import { useAuth } from './AuthContext';
import { db } from '../services/firebase';

const AppContext = createContext(null);

const initialState = {
    // Recipes
    recipes: sampleRecipes,
    favorites: [],
    generatedRecipes: [],
    selectedRecipe: null,
    searchHistory: [],

    // Ingredients
    ingredients: [],

    // Dietary filters
    activeFilters: [],

    // Meal Plan (7 days, 3 meals each)
    mealPlan: {
        Monday: { Breakfast: null, Lunch: null, Dinner: null },
        Tuesday: { Breakfast: null, Lunch: null, Dinner: null },
        Wednesday: { Breakfast: null, Lunch: null, Dinner: null },
        Thursday: { Breakfast: null, Lunch: null, Dinner: null },
        Friday: { Breakfast: null, Lunch: null, Dinner: null },
        Saturday: { Breakfast: null, Lunch: null, Dinner: null },
        Sunday: { Breakfast: null, Lunch: null, Dinner: null },
    },

    // Shopping list
    shoppingList: [],
    checkedItems: {},

    // Community
    communityRecipes: sampleRecipes.filter(r => r.shared),

    // UI State
    isGenerating: false,
    apiKey: '',
    geminiApiKey: '',
    toasts: [],

    // Settings
    settings: {
        darkMode: true,
        notifications: true,
        autoSave: true,
        servingSize: 4,
        measurementUnit: 'metric'
    }
};

function appReducer(state, action) {
    switch (action.type) {
        case 'LOAD_USER_STATE':
            return { ...initialState, ...action.payload, isGenerating: false, toasts: [] };

        case 'ADD_INGREDIENT':
            if (state.ingredients.includes(action.payload.toLowerCase())) return state;
            return { ...state, ingredients: [...state.ingredients, action.payload.toLowerCase()] };

        case 'REMOVE_INGREDIENT':
            return { ...state, ingredients: state.ingredients.filter(i => i !== action.payload) };

        case 'CLEAR_INGREDIENTS':
            return { ...state, ingredients: [] };

        case 'TOGGLE_FILTER':
            return {
                ...state,
                activeFilters: state.activeFilters.includes(action.payload)
                    ? state.activeFilters.filter(f => f !== action.payload)
                    : [...state.activeFilters, action.payload]
            };

        case 'SET_GENERATING':
            return { ...state, isGenerating: action.payload };

        case 'SET_GENERATED_RECIPES': {
            // Add ingredients to search history when generating
            const newHistory = [...new Set([...state.ingredients, ...state.searchHistory])].slice(0, 15);
            return {
                ...state,
                generatedRecipes: action.payload,
                isGenerating: false,
                searchHistory: newHistory
            };
        }

        case 'ADD_TO_FAVORITES': {
            const exists = state.favorites.find(r => r.id === action.payload.id);
            if (exists) return state;
            return { ...state, favorites: [...state.favorites, action.payload] };
        }

        case 'REMOVE_FROM_FAVORITES':
            return { ...state, favorites: state.favorites.filter(r => r.id !== action.payload) };

        case 'SELECT_RECIPE':
            return { ...state, selectedRecipe: action.payload };

        case 'SET_MEAL_PLAN':
            return {
                ...state,
                mealPlan: {
                    ...state.mealPlan,
                    [action.payload.day]: {
                        ...state.mealPlan[action.payload.day],
                        [action.payload.meal]: action.payload.recipe
                    }
                }
            };

        case 'REMOVE_FROM_MEAL_PLAN':
            return {
                ...state,
                mealPlan: {
                    ...state.mealPlan,
                    [action.payload.day]: {
                        ...state.mealPlan[action.payload.day],
                        [action.payload.meal]: null
                    }
                }
            };

        case 'GENERATE_SHOPPING_LIST': {
            const items = [];
            Object.values(state.mealPlan).forEach(day => {
                Object.values(day).forEach(recipe => {
                    if (recipe) {
                        recipe.ingredients.forEach(ing => {
                            if (!items.includes(ing)) items.push(ing);
                        });
                    }
                });
            });
            return { ...state, shoppingList: items, checkedItems: {} };
        }

        case 'TOGGLE_SHOPPING_ITEM':
            return {
                ...state,
                checkedItems: {
                    ...state.checkedItems,
                    [action.payload]: !state.checkedItems[action.payload]
                }
            };

        case 'SET_API_KEY':
            return { ...state, apiKey: action.payload };

        case 'SET_GEMINI_API_KEY':
            return { ...state, geminiApiKey: action.payload };

        case 'ADD_TOAST':
            return { ...state, toasts: [...state.toasts, { ...action.payload, id: Date.now() }] };

        case 'REMOVE_TOAST':
            return { ...state, toasts: state.toasts.filter(t => t.id !== action.payload) };

        case 'ADD_RECIPE':
            return { ...state, recipes: [action.payload, ...state.recipes] };

        case 'SHARE_RECIPE':
            return {
                ...state,
                communityRecipes: [{ ...action.payload, shared: true, likes: 0, comments: 0 }, ...state.communityRecipes]
            };

        case 'LIKE_RECIPE':
            return {
                ...state,
                communityRecipes: state.communityRecipes.map(r =>
                    r.id === action.payload ? { ...r, likes: r.likes + 1 } : r
                )
            };

        case 'UPDATE_SETTINGS':
            return { ...state, settings: { ...state.settings, ...action.payload } };

        default:
            return state;
    }
}

export function AppProvider({ children }) {
    const { user } = useAuth();
    const [state, dispatch] = useReducer(appReducer, initialState);
    const [isInitialized, setIsInitialized] = useState(false);
    const saveTimeout = useRef(null);

    // Sync Dark Mode with Body Class
    useEffect(() => {
        if (state.settings.darkMode) {
            document.body.classList.add('dark-mode');
        } else {
            document.body.classList.remove('dark-mode');
        }
    }, [state.settings.darkMode]);

    // Load user-specific state from Firestore when user changes
    useEffect(() => {
        const loadData = async () => {
            setIsInitialized(false);

            if (user) {
                // Add a global timeout to the loading process to prevent hanging
                const loadingTimeout = setTimeout(() => {
                    if (!isInitialized) {
                        console.warn("Firestore sync taking too long, falling back to local storage...");
                        const saved = localStorage.getItem(`flavor_ai_state_${user.uid}`);
                        if (saved) dispatch({ type: 'LOAD_USER_STATE', payload: JSON.parse(saved) });
                        setIsInitialized(true);
                    }
                }, 5000);

                try {
                    // Try Firestore first
                    const docRef = doc(db, 'users', user.uid);
                    const docSnap = await getDoc(docRef);

                    if (docSnap.exists()) {
                        dispatch({ type: 'LOAD_USER_STATE', payload: docSnap.data() });
                    } else {
                        // Fallback to localStorage if Firestore is empty
                        const saved = localStorage.getItem(`flavor_ai_state_${user.uid}`);
                        if (saved) {
                            dispatch({ type: 'LOAD_USER_STATE', payload: JSON.parse(saved) });
                        } else {
                            dispatch({ type: 'LOAD_USER_STATE', payload: initialState });
                        }
                    }
                } catch (e) {
                    console.error('Failed to load user state from cloud:', e);

                    if (e.message?.includes('Database') && e.message?.includes('not found')) {
                        console.error('CRITICAL: Firestore database has not been created in the Firebase Console for this project.');
                        addToast('Cloud sync unavailable: Database not found. Using local storage.', 'warning');
                    }

                    // Critical fallback to localStorage on error
                    const saved = localStorage.getItem(`flavor_ai_state_${user.uid}`);
                    if (saved) dispatch({ type: 'LOAD_USER_STATE', payload: JSON.parse(saved) });
                } finally {
                    clearTimeout(loadingTimeout);
                    setIsInitialized(true);
                }
            } else {
                // For guest users, we are "initialized" for the local session
                dispatch({ type: 'LOAD_USER_STATE', payload: initialState });
                setIsInitialized(true);
            }
        };
        loadData();
    }, [user]);

    // Save user-specific state to Firestore (Debounced)
    useEffect(() => {
        // CRITICAL: We only save if we have a user AND we've finished loading THEIR data.
        if (user && isInitialized) {
            const stateToSave = { ...state };

            // Clean up state before saving
            delete stateToSave.isGenerating;
            delete stateToSave.toasts;
            delete stateToSave.selectedRecipe;

            // Debounce the save to Firestore
            if (saveTimeout.current) clearTimeout(saveTimeout.current);
            saveTimeout.current = setTimeout(async () => {
                try {
                    // Double check initialization before actual write
                    await setDoc(doc(db, 'users', user.uid), stateToSave);
                    localStorage.setItem(`flavor_ai_state_${user.uid}`, JSON.stringify(stateToSave));
                } catch (e) {
                    console.error('Failed to save user state to Firestore:', e);
                }
            }, 1500); // Increased debounce to be safer
        }

        return () => {
            if (saveTimeout.current) clearTimeout(saveTimeout.current);
        };
    }, [state, user, isInitialized]);

    const addToast = useCallback((message, type = 'success') => {
        const toast = { message, type };
        dispatch({ type: 'ADD_TOAST', payload: toast });
        setTimeout(() => {
            dispatch({ type: 'REMOVE_TOAST', payload: Date.now() });
        }, 3000);
    }, []);

    return (
        <AppContext.Provider value={{ state, dispatch, addToast, isInitialized }}>
            {children}
        </AppContext.Provider>
    );
}

export function useApp() {
    const context = useContext(AppContext);
    if (!context) throw new Error('useApp must be used within AppProvider');
    return context;
}
