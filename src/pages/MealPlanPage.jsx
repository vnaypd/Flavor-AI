import { useState } from 'react';
import { motion } from 'framer-motion';
import { CalendarDays, ShoppingCart, Trash2, ChevronRight, Flame, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { daysOfWeek, mealTypes } from '../data/sampleRecipes';
import { calculateMealPlanNutrition } from '../services/aiService';
import { useNavigate } from 'react-router-dom';

export default function MealPlanPage() {
    const { state, dispatch, addToast } = useApp();
    const navigate = useNavigate();
    const [showRecipePicker, setShowRecipePicker] = useState(null); // { day, meal }

    const nutrition = calculateMealPlanNutrition(state.mealPlan);

    const allRecipes = [...state.recipes, ...state.favorites, ...state.generatedRecipes];
    const uniqueRecipes = allRecipes.filter((r, idx, arr) =>
        arr.findIndex(x => x.id === r.id) === idx
    );

    const handleAddRecipe = (recipe) => {
        if (showRecipePicker) {
            dispatch({
                type: 'SET_MEAL_PLAN',
                payload: {
                    day: showRecipePicker.day,
                    meal: showRecipePicker.meal,
                    recipe
                }
            });
            setShowRecipePicker(null);
            addToast(`Added ${recipe.title} to ${showRecipePicker.day} ${showRecipePicker.meal}`, 'success');
        }
    };

    const handleRemove = (day, meal) => {
        dispatch({ type: 'REMOVE_FROM_MEAL_PLAN', payload: { day, meal } });
        addToast('Removed from meal plan', 'info');
    };

    const handleGenerateShoppingList = () => {
        dispatch({ type: 'GENERATE_SHOPPING_LIST' });
        addToast('Shopping list generated! 🛒', 'success');
        navigate('/shopping-list');
    };

    const today = new Date().toLocaleDateString('en-US', { weekday: 'long' });

    return (
        <div className="page-container">
            <div className="page-header">
                <h2>
                    Weekly <span className="accent">Meal Plan</span>
                </h2>
                <p>Plan your meals for the week and generate shopping lists automatically</p>
            </div>

            {/* Nutrition Summary */}
            <div className="stats-grid" style={{ marginBottom: '24px' }}>
                <div className="stat-card">
                    <div className="stat-icon orange">🔥</div>
                    <div>
                        <div className="stat-value">{nutrition.dailyAvg.calories}</div>
                        <div className="stat-label">Avg. Calories / Day</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon green">💪</div>
                    <div>
                        <div className="stat-value">{nutrition.dailyAvg.protein}g</div>
                        <div className="stat-label">Avg. Protein / Day</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon purple">🍽️</div>
                    <div>
                        <div className="stat-value">{nutrition.mealCount}</div>
                        <div className="stat-label">Meals Planned</div>
                    </div>
                </div>
                <div className="stat-card">
                    <div className="stat-icon blue">📋</div>
                    <div>
                        <div className="stat-value">{nutrition.totals.calories}</div>
                        <div className="stat-label">Total Weekly Cal</div>
                    </div>
                </div>
            </div>

            {/* Macro Dashboard */}
            <div className="card-glass" style={{ padding: '24px', marginBottom: '32px' }}>
                <h3 style={{ marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '1.2rem' }}>
                    <Flame size={20} style={{ color: 'var(--accent-orange)' }} />
                    Macro Breakdown
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '30px' }}>
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.9rem' }}>
                            <span style={{ fontWeight: 600 }}>Protein</span>
                            <span style={{ color: 'var(--text-secondary)' }}>{nutrition.dailyAvg.protein}g / day</span>
                        </div>
                        <div style={{ height: '8px', background: 'var(--bg-tertiary)', borderRadius: '10px', overflow: 'hidden' }}>
                            <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min((nutrition.dailyAvg.protein / 150) * 100, 100)}%` }}
                                style={{ height: '100%', background: 'var(--accent-green)' }}
                            />
                        </div>
                    </div>
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.9rem' }}>
                            <span style={{ fontWeight: 600 }}>Carbs</span>
                            <span style={{ color: 'var(--text-secondary)' }}>{nutrition.dailyAvg.carbs}g / day</span>
                        </div>
                        <div style={{ height: '8px', background: 'var(--bg-tertiary)', borderRadius: '10px', overflow: 'hidden' }}>
                            <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min((nutrition.dailyAvg.carbs / 250) * 100, 100)}%` }}
                                style={{ height: '100%', background: 'var(--accent-blue)' }}
                            />
                        </div>
                    </div>
                    <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.9rem' }}>
                            <span style={{ fontWeight: 600 }}>Fat</span>
                            <span style={{ color: 'var(--text-secondary)' }}>{nutrition.dailyAvg.fat}g / day</span>
                        </div>
                        <div style={{ height: '8px', background: 'var(--bg-tertiary)', borderRadius: '10px', overflow: 'hidden' }}>
                            <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min((nutrition.dailyAvg.fat / 70) * 100, 100)}%` }}
                                style={{ height: '100%', background: 'var(--accent-orange)' }}
                            />
                        </div>
                    </div>
                </div>
            </div>

            {/* Generate Shopping List */}
            {nutrition.mealCount > 0 && (
                <div style={{ marginBottom: '24px' }}>
                    <button
                        className="btn btn-primary btn-lg"
                        onClick={handleGenerateShoppingList}
                        id="generate-shopping-list-btn"
                    >
                        <ShoppingCart size={20} />
                        Generate Shopping List
                    </button>
                </div>
            )}

            {/* Meal Plan Grid */}
            <div className="meal-plan-grid">
                {daysOfWeek.map(day => (
                    <div
                        key={day}
                        className={`meal-day-card ${day === today ? 'today' : ''}`}
                    >
                        <div className={`meal-day-header ${day === today ? 'today' : ''}`}>
                            {day.slice(0, 3)}
                            {day === today && <span style={{ marginLeft: '6px', fontSize: '0.6rem' }}>TODAY</span>}
                        </div>

                        {['Breakfast', 'Lunch', 'Dinner'].map(meal => {
                            const recipe = state.mealPlan[day]?.[meal];
                            return (
                                <div className="meal-slot" key={meal}>
                                    <div className="meal-slot-label">{meal}</div>
                                    {recipe ? (
                                        <div>
                                            <div className="meal-slot-content" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                                                <span
                                                    style={{ cursor: 'pointer', flex: 1 }}
                                                    onClick={() => {
                                                        dispatch({ type: 'SELECT_RECIPE', payload: recipe });
                                                        navigate(`/recipe/${recipe.id}`);
                                                    }}
                                                >
                                                    {recipe.image} {recipe.title}
                                                </span>
                                                <button
                                                    onClick={() => handleRemove(day, meal)}
                                                    style={{ color: 'var(--text-tertiary)', padding: '2px', flexShrink: 0 }}
                                                >
                                                    <X size={12} />
                                                </button>
                                            </div>
                                            <div style={{ fontSize: '0.7rem', color: 'var(--text-tertiary)', marginTop: '2px' }}>
                                                {recipe.calories} cal
                                            </div>
                                        </div>
                                    ) : (
                                        <button
                                            className="add-meal-btn"
                                            onClick={() => setShowRecipePicker({ day, meal })}
                                        >
                                            + Add
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                ))}
            </div>

            {/* Recipe Picker Modal */}
            {showRecipePicker && (
                <div className="modal-overlay" onClick={() => setShowRecipePicker(null)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Choose Recipe for {showRecipePicker.day} - {showRecipePicker.meal}</h3>
                            <button className="btn btn-ghost btn-icon" onClick={() => setShowRecipePicker(null)}>
                                ✕
                            </button>
                        </div>
                        <div className="modal-body" style={{ maxHeight: '400px', overflowY: 'auto' }}>
                            {uniqueRecipes.length > 0 ? (
                                uniqueRecipes.map(recipe => (
                                    <div
                                        key={recipe.id}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: '12px',
                                            padding: '12px',
                                            borderRadius: 'var(--radius-md)',
                                            cursor: 'pointer',
                                            transition: 'background 0.2s',
                                            marginBottom: '4px'
                                        }}
                                        onClick={() => handleAddRecipe(recipe)}
                                        onMouseEnter={(e) => e.currentTarget.style.background = 'var(--bg-glass-hover)'}
                                        onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                                    >
                                        <span style={{ fontSize: '1.5rem' }}>{recipe.image}</span>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{recipe.title}</div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-tertiary)' }}>
                                                {recipe.calories} cal · {recipe.cookTime} min
                                            </div>
                                        </div>
                                        <ChevronRight size={16} style={{ color: 'var(--text-tertiary)' }} />
                                    </div>
                                ))
                            ) : (
                                <div className="empty-state" style={{ padding: '24px' }}>
                                    <p>No recipes available. Generate some recipes first!</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
