import { useState, useRef, useEffect } from 'react';
import { Sparkles, Plus, X, Wand2, ChefHat, Lightbulb, RotateCcw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { dietaryOptions, ingredientSuggestions } from '../data/sampleRecipes';
import { generateRecipesWithAI } from '../services/aiService';
import RecipeCard from '../components/RecipeCard';

const chefThoughts = [
    "Crafting gourmet flavors...",
    "Perfecting dietary balance...",
    "Consulting seasoning charts...",
    "Brainstorming creative pairings...",
    "Finalizing culinary details...",
];

export default function GeneratePage() {
    const { state, dispatch, addToast } = useApp();
    const [inputValue, setInputValue] = useState('');
    const [showSuggestions, setShowSuggestions] = useState(false);
    const [thoughtIndex, setThoughtIndex] = useState(0);
    const [includeBeverages, setIncludeBeverages] = useState(false);
    const [customNotes, setCustomNotes] = useState('');
    const inputRef = useRef(null);

    useEffect(() => {
        let interval;
        if (state.isGenerating) {
            interval = setInterval(() => {
                setThoughtIndex(prev => (prev + 1) % chefThoughts.length);
            }, 2000);
        }
        return () => clearInterval(interval);
    }, [state.isGenerating]);

    const filteredSuggestions = ingredientSuggestions
        .filter(s =>
            s.toLowerCase().includes(inputValue.toLowerCase()) &&
            !state.ingredients.includes(s)
        )
        .slice(0, 8);

    const handleAddIngredient = (ingredient) => {
        const trimmed = ingredient.trim().toLowerCase();
        if (trimmed) {
            dispatch({ type: 'ADD_INGREDIENT', payload: trimmed });
            setInputValue('');
            setShowSuggestions(false);
            setTimeout(() => {
                if (inputRef.current) inputRef.current.focus();
            }, 0);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && inputValue.trim()) {
            handleAddIngredient(inputValue);
        }
    };

    const handleGenerate = async (isLoadMore = false) => {
        if (state.ingredients.length === 0) {
            addToast('Please add at least one ingredient', 'error');
            return;
        }

        dispatch({ type: 'SET_GENERATING', payload: true });

        try {
            const data = await generateRecipesWithAI(
                state.ingredients,
                state.activeFilters,
                state.apiKey,
                state.geminiApiKey,
                includeBeverages,
                customNotes
            );

            // If it's a new search, we REPLACE. If it's load more, we APPEND.
            if (!isLoadMore) {
                dispatch({ type: 'SET_GENERATED_RECIPES', payload: data });
                addToast(`${data.length} fresh gourmet recipes curated! 👨‍🍳`, 'success');
            } else {
                dispatch({ type: 'SET_GENERATED_RECIPES', payload: [...state.generatedRecipes, ...data] });
                addToast(`${data.length} more gourmet ideas added! 👨‍🍳`, 'success');
            }
        } catch (error) {
            dispatch({ type: 'SET_GENERATING', payload: false });
            addToast(`Error: ${error.message || 'Generation failed'}`, 'error');
        }
    };

    return (
        <div className="page-container">
            <div className="page-header">
                <h2>
                    <span className="accent">Gourmet</span> Recipe Generator
                </h2>
                <p>Add ingredients and let our AI Masterchef create detailed culinary masterpieces</p>
            </div>

            <div className="ingredient-input-area">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                    <ChefHat size={22} style={{ color: 'var(--accent-primary)' }} />
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>Ingredient List</h3>
                </div>

                <div className="input-group" style={{ position: 'relative' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <input
                            ref={inputRef}
                            type="text"
                            className="input"
                            placeholder="Add chicken, garlic, rice..."
                            value={inputValue}
                            onChange={(e) => {
                                setInputValue(e.target.value);
                                setShowSuggestions(e.target.value.length > 0);
                            }}
                            onKeyDown={handleKeyDown}
                            onFocus={() => inputValue.length > 0 && setShowSuggestions(true)}
                            onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                        />
                        <button
                            className="btn btn-primary"
                            onClick={() => handleAddIngredient(inputValue)}
                            disabled={!inputValue.trim()}
                        >
                            <Plus size={18} />
                            Add
                        </button>
                    </div>

                    {showSuggestions && filteredSuggestions.length > 0 && (
                        <div style={{
                            position: 'absolute', top: '100%', left: 0, right: 0, marginTop: '4px',
                            background: 'var(--bg-secondary)', border: '1px solid var(--border-color)',
                            borderRadius: 'var(--radius-md)', overflow: 'hidden', zIndex: 50, boxShadow: 'var(--shadow-lg)'
                        }}>
                            {filteredSuggestions.map(suggestion => (
                                <button
                                    key={suggestion}
                                    style={{ width: '100%', padding: '10px 16px', textAlign: 'left', fontSize: '0.9rem', color: 'var(--text-primary)' }}
                                    onMouseDown={(e) => {
                                        e.preventDefault();
                                        handleAddIngredient(suggestion);
                                    }}
                                >
                                    {suggestion}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                <motion.div layout className="ingredient-tags" style={{ marginTop: '12px' }}>
                    <AnimatePresence>
                        {state.ingredients.map(ingredient => (
                            <motion.div layout initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} className="ingredient-tag" key={ingredient}>
                                {ingredient}
                                <button onClick={() => dispatch({ type: 'REMOVE_INGREDIENT', payload: ingredient })}>
                                    <X size={12} />
                                </button>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                    {state.ingredients.length > 0 && (
                        <button className="btn btn-ghost btn-sm" onClick={() => dispatch({ type: 'CLEAR_INGREDIENTS' })}>Clear all</button>
                    )}
                </motion.div>

                <div style={{ marginTop: '24px' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: 600 }}>Preferences</span>
                    <div className="dietary-filters" style={{ marginTop: '8px' }}>
                        {dietaryOptions.map(diet => (
                            <button key={diet.id} className={`diet-filter-btn ${state.activeFilters.includes(diet.id) ? 'active' : ''}`} onClick={() => dispatch({ type: 'TOGGLE_FILTER', payload: diet.id })}>
                                <span className="emoji">{diet.emoji}</span>
                                {diet.label}
                            </button>
                        ))}
                        <button className={`diet-filter-btn ${includeBeverages ? 'active' : ''}`} onClick={() => setIncludeBeverages(!includeBeverages)}>
                            <span className="emoji">🥤</span>
                            Juices & Shakes
                        </button>
                    </div>
                </div>

                <div style={{ marginTop: '24px' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: 600 }}>Chef Notes (Custom Instructions)</span>
                    <input
                        type="text"
                        className="input-field"
                        placeholder="e.g. Extra spicy, No cilantro, Kid-friendly, Low sodium..."
                        value={customNotes}
                        onChange={(e) => setCustomNotes(e.target.value)}
                        style={{ marginTop: '8px' }}
                    />
                </div>

                <div style={{ marginTop: '32px', display: 'flex', justifyContent: 'center' }}>
                    <button className="btn btn-primary btn-lg" onClick={() => handleGenerate(false)} disabled={state.isGenerating || state.ingredients.length === 0} style={{ minWidth: '280px' }}>
                        {state.isGenerating ? "Generating Detailed Recipes..." : <><Wand2 size={20} /> Generate Recipes</>}
                    </button>
                </div>
            </div>

            <AnimatePresence>
                {state.isGenerating && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="generating-overlay">
                        <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ repeat: Infinity, duration: 2 }} className="generating-spinner">👨‍🍳</motion.div>
                        <h3 style={{ fontSize: '1.4rem', fontWeight: 800 }}>Masterchef AI at Work</h3>
                        <p style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>{chefThoughts[thoughtIndex]}</p>
                    </motion.div>
                )}
            </AnimatePresence>

            {!state.isGenerating && state.generatedRecipes.length > 0 && (
                <div style={{ marginTop: '40px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
                        <Sparkles size={22} style={{ color: 'var(--accent-primary)' }} />
                        <h3 style={{ fontSize: '1.2rem', fontWeight: 700 }}>Curated Recipes</h3>
                    </div>
                    <div className="recipe-grid">
                        {state.generatedRecipes.map(recipe => (
                            <RecipeCard key={recipe.id} recipe={recipe} />
                        ))}
                    </div>

                    <div style={{ marginTop: '40px', display: 'flex', justifyContent: 'center' }}>
                        <button
                            className="btn btn-secondary"
                            onClick={() => handleGenerate(true)}
                            disabled={state.isGenerating}
                            style={{ gap: '10px' }}
                        >
                            <RotateCcw size={18} /> Load More Gourmet Ideas
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
