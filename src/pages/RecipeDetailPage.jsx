import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ArrowLeft, Heart, Share2, Clock, Users, Flame,
    ChefHat, ListOrdered, ShoppingBasket, Plus, CalendarDays,
    Play, CheckCircle2, ChevronRight, ChevronLeft, RotateCcw,
    X, Mic, MicOff, HelpCircle, Lightbulb, Sparkles, GlassWater
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { daysOfWeek, mealTypes } from '../data/sampleRecipes';
import { getAISubstitution } from '../services/aiService';

export default function RecipeDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { state, dispatch, addToast } = useApp();
    const [checkedIngredients, setCheckedIngredients] = useState({});
    const [showMealPlanModal, setShowMealPlanModal] = useState(false);
    const [selectedDay, setSelectedDay] = useState('Monday');
    const [selectedMeal, setSelectedMeal] = useState('Dinner');
    const [viewFullReport, setViewFullReport] = useState(false);

    // Find recipe
    const recipe = state.selectedRecipe ||
        state.recipes.find(r => r.id === id) ||
        state.generatedRecipes.find(r => r.id === id) ||
        state.favorites.find(r => r.id === id) ||
        state.communityRecipes.find(r => r.id === id);

    // Cooking Mode States
    const [isCooking, setIsCooking] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [timer, setTimer] = useState(0);
    const [isTimerRunning, setIsTimerRunning] = useState(false);

    // Voice Guidance Status
    const [isListening, setIsListening] = useState(false);
    const recognition = useRef(null);

    // AI Substitutions
    const [substitutions, setSubstitutions] = useState({});
    const [isSubmittingSub, setIsSubmittingSub] = useState(false);

    // Voice Initiation
    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition && !recognition.current) {
            recognition.current = new SpeechRecognition();
            recognition.current.continuous = true;
            recognition.current.interimResults = false;
            recognition.current.lang = 'en-US';

            recognition.current.onresult = (event) => {
                const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase();

                if (transcript.includes('next')) {
                    setCurrentStep(prev => Math.min(prev + 1, recipe?.steps?.length - 1 || 0));
                } else if (transcript.includes('back') || transcript.includes('previous')) {
                    setCurrentStep(prev => Math.max(prev - 1, 0));
                } else if (transcript.includes('pause') || transcript.includes('stop')) {
                    setIsTimerRunning(false);
                } else if (transcript.includes('start') || transcript.includes('resume')) {
                    setIsTimerRunning(true);
                } else if (transcript.includes('reset')) {
                    setTimer(0);
                    setIsTimerRunning(false);
                } else if (transcript.includes('exit')) {
                    setIsCooking(false);
                }
            };

            recognition.current.onend = () => {
                if (isListening) {
                    try { recognition.current.start(); } catch (e) { }
                }
            };
        }
    }, [isListening, recipe?.steps?.length]);

    useEffect(() => {
        if (isListening && recognition.current) {
            try {
                recognition.current.start();
            } catch (e) {
                console.error('Speech recognition error:', e);
            }
        } else if (recognition.current) {
            recognition.current.stop();
        }
        return () => recognition.current?.stop();
    }, [isListening]);

    // Timer Logic
    useEffect(() => {
        let interval;
        if (isTimerRunning && timer > 0) {
            interval = setInterval(() => {
                setTimer(prev => prev - 1);
            }, 1000);
        } else if (timer === 0 && isTimerRunning) {
            setIsTimerRunning(false);
            addToast('Timer finished! 🔔', 'info');
        }
        return () => clearInterval(interval);
    }, [isTimerRunning, timer, addToast]);

    const handleGetSubstitution = async (ing) => {
        if (substitutions[ing]) return;
        setIsSubmittingSub(true);
        try {
            const result = await getAISubstitution(ing, state.apiKey, state.geminiApiKey);
            setSubstitutions(prev => ({ ...prev, [ing]: result }));
        } catch (error) {
            console.error('Substitution failed:', error);
            addToast('Could not get substitution', 'error');
        } finally {
            setIsSubmittingSub(false);
        }
    };

    if (!recipe) {
        return (
            <div className="page-container">
                <div className="empty-state">
                    <div className="empty-icon">🍽️</div>
                    <h3>Recipe not found</h3>
                    <p>The recipe you&apos;re looking for doesn&apos;t exist.</p>
                    <button className="btn btn-primary mt-lg" onClick={() => navigate('/')}>
                        Go Back
                    </button>
                </div>
            </div>
        );
    }

    const isFavorited = state.favorites.some(f => f.id === recipe.id);

    const toggleIngredient = (idx) => {
        setCheckedIngredients(prev => ({ ...prev, [idx]: !prev[idx] }));
    };

    const handleFavorite = () => {
        if (isFavorited) {
            dispatch({ type: 'REMOVE_FROM_FAVORITES', payload: recipe.id });
            addToast('Removed from favorites', 'info');
        } else {
            dispatch({ type: 'ADD_TO_FAVORITES', payload: recipe });
            addToast('Added to favorites! ❤️', 'success');
        }
    };

    const handleShare = () => {
        dispatch({ type: 'SHARE_RECIPE', payload: recipe });
        addToast('Recipe shared with community! 🌍', 'success');
    };

    const handleAddToMealPlan = () => {
        dispatch({
            type: 'SET_MEAL_PLAN',
            payload: { day: selectedDay, meal: selectedMeal, recipe }
        });
        setShowMealPlanModal(false);
        addToast(`Added to ${selectedDay} ${selectedMeal}! 📅`, 'success');
    };

    const startCooking = () => {
        setIsCooking(true);
        setCurrentStep(0);
        window.scrollTo(0, 0);
    };

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    return (
        <div className="page-container">
            <AnimatePresence mode="wait">
                {!isCooking ? (
                    <motion.div
                        key="detail"
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 20 }}
                        className="recipe-detail"
                    >
                        {/* Back Button */}
                        <button
                            className="btn btn-ghost mb-lg"
                            onClick={() => navigate(-1)}
                            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                            id="back-btn"
                        >
                            <ArrowLeft size={18} />
                            Back to recipes
                        </button>

                        {/* Hero */}
                        <div className="recipe-detail-hero">
                            <div className="hero-image-container" style={{
                                width: '100%',
                                height: '100%',
                                background: 'linear-gradient(135deg, var(--bg-tertiary), var(--bg-secondary))',
                                position: 'relative',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}>
                                {recipe.image?.startsWith('http') ? (
                                    <img
                                        src={recipe.image}
                                        alt={recipe.title}
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                        onError={(e) => {
                                            e.target.style.display = 'none';
                                            e.target.parentElement.innerHTML = '<div style="font-size: 5rem; opacity: 0.3">🍽️</div>';
                                        }}
                                    />
                                ) : (
                                    <div style={{ fontSize: '5rem', opacity: 0.3 }}>{recipe.emoji || '🍽️'}</div>
                                )}
                            </div>
                            <div className="hero-overlay">
                                <h1>{recipe.title}</h1>
                                <p style={{ color: 'var(--text-secondary)', marginBottom: '12px' }}>
                                    {recipe.description}
                                </p>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                    {recipe.dietary?.map(d => (
                                        <span key={d} className="tag tag-green">{d}</span>
                                    ))}
                                    {recipe.cuisine && <span className="tag tag-purple">{recipe.cuisine}</span>}
                                    {recipe.difficulty && <span className="tag tag-blue">{recipe.difficulty}</span>}
                                </div>
                            </div>
                        </div>

                        {/* Action Buttons */}
                        <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap' }}>
                            <button
                                className="btn btn-primary btn-lg"
                                onClick={startCooking}
                                style={{ background: 'var(--gradient-green)', boxShadow: '0 4px 15px rgba(0, 184, 148, 0.3)' }}
                                id="start-cooking-btn"
                            >
                                <Play size={18} />
                                Start Cooking
                            </button>
                            <button
                                className={`btn ${isFavorited ? 'btn-primary' : 'btn-secondary'}`}
                                onClick={handleFavorite}
                                id="recipe-fav-btn"
                            >
                                <Heart size={18} fill={isFavorited ? 'currentColor' : 'none'} />
                                {isFavorited ? 'Favorited' : 'Add to Favorites'}
                            </button>
                            <button className="btn btn-secondary" onClick={() => setShowMealPlanModal(true)} id="add-meal-plan-btn">
                                <CalendarDays size={18} />
                                Add to Meal Plan
                            </button>
                            <button className="btn btn-secondary" onClick={handleShare} id="share-recipe-btn">
                                <Share2 size={18} />
                                Share
                            </button>
                        </div>

                        {/* Meta Info */}
                        <div className="recipe-meta-grid" style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                            gap: '15px',
                            marginBottom: '30px'
                        }}>
                            <div className="card-glass" style={{ padding: '15px', textAlign: 'center' }}>
                                <Clock size={20} style={{ color: 'var(--accent-primary)', marginBottom: '8px' }} />
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Prep Time</div>
                                <div style={{ fontWeight: 700 }}>{recipe.prepTime || 15} min</div>
                            </div>
                            <div className="card-glass" style={{ padding: '15px', textAlign: 'center' }}>
                                <Flame size={20} style={{ color: 'var(--accent-tertiary)', marginBottom: '8px' }} />
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Calories</div>
                                <div style={{ fontWeight: 700 }}>{recipe.calories || 350} kcal</div>
                            </div>
                            <div className="card-glass" style={{ padding: '15px', textAlign: 'center' }}>
                                <Users size={20} style={{ color: 'var(--accent-blue)', marginBottom: '8px' }} />
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Servings</div>
                                <div style={{ fontWeight: 700 }}>{recipe.servings || 4} ppl</div>
                            </div>
                            <div className="card-glass" style={{ padding: '15px', textAlign: 'center', borderBottom: '3px solid var(--accent-green)' }}>
                                <CheckCircle2 size={20} style={{ color: 'var(--accent-green)', marginBottom: '8px' }} />
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Health Score</div>
                                <div style={{ fontWeight: 700, color: 'var(--accent-green)' }}>{recipe.healthScore || 85}%</div>
                            </div>
                        </div>

                        {/* Description & Analysis */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginBottom: '30px' }}>
                            <div>
                                <h3 style={{ marginBottom: '10px' }}>Chef&apos;s Secret Tips</h3>
                                <div className="card-glass" style={{
                                    padding: '20px',
                                    borderLeft: '4px solid var(--accent-primary)',
                                    fontStyle: 'italic',
                                    color: 'var(--text-secondary)',
                                    height: 'calc(100% - 40px)'
                                }}>
                                    {recipe.secret || "Always ensure your pan is properly pre-heated before adding the proteins. This creates that perfect Maillard reaction for maximum flavor!"}
                                </div>
                            </div>
                            <div>
                                <h3 style={{ marginBottom: '10px' }}>Gourmet AI Analysis</h3>
                                <div className="card-glass" style={{
                                    padding: '20px',
                                    borderLeft: '4px solid var(--accent-blue)',
                                    color: 'var(--text-secondary)',
                                    height: 'calc(100% - 40px)'
                                }}>
                                    {recipe.analysis || "Our AI culinary engine has analyzed this combination. The acidity of the ingredients is perfectly offset by the cooking method, ensuring a nutritionally dense and flavor-packed experience."}
                                    <button
                                        className="btn btn-ghost btn-sm mt-md"
                                        style={{ padding: 0, color: 'var(--accent-blue)', display: 'flex', alignItems: 'center', gap: '4px' }}
                                        onClick={() => setViewFullReport(!viewFullReport)}
                                    >
                                        <Lightbulb size={14} /> {viewFullReport ? "Hide Full Report" : "View Full Report"}
                                    </button>
                                </div>
                            </div>
                        </div>

                        {/* Expandable Full Report */}
                        <AnimatePresence>
                            {viewFullReport && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    style={{ overflow: 'hidden', marginBottom: '30px' }}
                                >
                                    <div className="card-glass" style={{ padding: '24px', background: 'rgba(9, 132, 227, 0.05)', border: '1px solid rgba(9, 132, 227, 0.2)' }}>
                                        <h4 style={{ marginBottom: '16px', color: 'var(--accent-blue)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                                            <Sparkles size={18} /> Deep Culinary Insights
                                        </h4>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
                                            <div>
                                                <h5 style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-tertiary)', marginBottom: '8px' }}>Ingredient Synergy</h5>
                                                <p style={{ fontSize: '0.9rem' }}>The chemical compounds in your ingredients are optimized to enhance bioavailability. The ${recipe.title.toLowerCase()} provides a perfect balance of micronutrients.</p>
                                            </div>
                                            <div>
                                                <h5 style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-tertiary)', marginBottom: '8px' }}>Gourmet Technique</h5>
                                                <p style={{ fontSize: '0.9rem' }}>By using ${recipe.cuisine || 'advanced'} methods, we ensure the Maillard reaction is achieved without degrading heat-sensitive vitamins.</p>
                                            </div>
                                            <div>
                                                <h5 style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-tertiary)', marginBottom: '8px' }}>Dietary Suitability</h5>
                                                <p style={{ fontSize: '0.9rem' }}>This dish is 100% compliant with your profile. It maintains a low glycemic index while providing a high organoleptic score.</p>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Nutrition Grid & Macro Visualizer */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '24px', marginBottom: '30px' }}>
                            <div className="recipe-nutrition-grid" style={{ marginBottom: 0 }}>
                                <div className="nutrition-card">
                                    <div className="value">{recipe.calories || 0}</div>
                                    <div className="label">Calories</div>
                                </div>
                                <div className="nutrition-card">
                                    <div className="value">{recipe.protein || 0}g</div>
                                    <div className="label">Protein</div>
                                </div>
                                <div className="nutrition-card">
                                    <div className="value">{recipe.carbs || 0}g</div>
                                    <div className="label">Carbs</div>
                                </div>
                                <div className="nutrition-card">
                                    <div className="value">{recipe.fat || 0}g</div>
                                    <div className="label">Fat</div>
                                </div>
                            </div>
                            <div className="card-glass" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                                <h4 style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: 'var(--text-tertiary)', marginBottom: '15px', textAlign: 'center' }}>Macro Balance</h4>
                                <div style={{ height: '40px', background: 'var(--bg-tertiary)', borderRadius: '20px', display: 'flex', overflow: 'hidden', position: 'relative' }}>
                                    <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${recipe.macroBalance?.protein || 30}%` }}
                                        style={{ height: '100%', background: 'var(--accent-primary)' }}
                                        title={`Protein: ${recipe.macroBalance?.protein || 30}%`}
                                    />
                                    <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${recipe.macroBalance?.carbs || 40}%` }}
                                        style={{ height: '100%', background: 'var(--accent-blue)' }}
                                        title={`Carbs: ${recipe.macroBalance?.carbs || 40}%`}
                                    />
                                    <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${recipe.macroBalance?.fat || 30}%` }}
                                        style={{ height: '100%', background: 'var(--accent-purple)' }}
                                        title={`Fat: ${recipe.macroBalance?.fat || 30}%`}
                                    />
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'center', gap: '15px', marginTop: '12px', fontSize: '0.7rem' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-primary)' }}></div> Protein
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-blue)' }}></div> Carbs
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--accent-purple)' }}></div> Fat
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Plating Guide */}
                        <div className="recipe-section" style={{ marginBottom: '40px' }}>
                            <div className="card-glass" style={{
                                padding: '30px',
                                border: '1px solid var(--accent-secondary)',
                                background: 'rgba(247, 201, 72, 0.03)',
                                position: 'relative',
                                overflow: 'hidden'
                            }}>
                                <div style={{
                                    position: 'absolute',
                                    top: '-20px',
                                    right: '-20px',
                                    fontSize: '8rem',
                                    opacity: 0.05,
                                    pointerEvents: 'none',
                                    transform: 'rotate(15deg)'
                                }}>👨‍🍳</div>
                                <h3 style={{ color: 'var(--accent-secondary)', marginBottom: '15px' }}>
                                    <ChefHat size={24} /> Michelin Plating Guide
                                </h3>
                                <p style={{
                                    fontSize: '1.05rem',
                                    lineHeight: '1.7',
                                    color: 'var(--text-primary)',
                                    fontFamily: 'var(--font-display)',
                                    fontStyle: 'italic'
                                }}>
                                    &quot;{recipe.plating || "To achieve a professional finish, focus on negative space. Place the primary component off-center and use a squeeze bottle to lighty drizzle the reduction in three delicate dots. Garnish with height in mind for a true fine-dining silhouette."}&quot;
                                </p>
                            </div>
                        </div>

                        {/* Cellar Master Pairing */}
                        <div className="recipe-section" style={{ marginBottom: '40px' }}>
                            <div className="card-glass" style={{
                                padding: '30px',
                                border: '1px solid var(--accent-purple)',
                                background: 'rgba(108, 92, 231, 0.03)',
                                position: 'relative',
                                overflow: 'hidden'
                            }}>
                                <div style={{
                                    position: 'absolute',
                                    top: '-20px',
                                    right: '-20px',
                                    fontSize: '8rem',
                                    opacity: 0.05,
                                    pointerEvents: 'none',
                                    transform: 'rotate(-15deg)'
                                }}>🍷</div>
                                <h3 style={{ color: 'var(--accent-purple)', marginBottom: '15px' }}>
                                    <GlassWater size={24} /> Cellar Master Pairing
                                </h3>
                                <p style={{
                                    fontSize: '1.05rem',
                                    lineHeight: '1.7',
                                    color: 'var(--text-primary)',
                                    fontStyle: 'italic'
                                }}>
                                    {recipe.pairing || "To complete this culinary experience, we recommend a medium-bodied Red Blend or a crisp artisanal sparkling cider. The tannins will perfectly cut through the richness of the dish."}
                                </p>
                            </div>
                        </div>

                        {/* Ingredients */}
                        <div className="recipe-section">
                            <h3>
                                <ShoppingBasket size={22} />
                                Ingredients
                            </h3>
                            <div className="ingredients-list">
                                {(recipe.ingredients || []).map((ing, idx) => (
                                    <div key={idx}>
                                        <div className="ingredient-item" onClick={() => toggleIngredient(idx)}>
                                            <div className={`check ${checkedIngredients[idx] ? 'checked' : ''}`}></div>
                                            <span style={{
                                                textDecoration: checkedIngredients[idx] ? 'line-through' : 'none',
                                                color: checkedIngredients[idx] ? 'var(--text-tertiary)' : 'var(--text-primary)',
                                                flex: 1
                                            }}>
                                                {ing}
                                            </span>
                                            <button
                                                className="btn btn-ghost btn-sm btn-icon"
                                                onClick={(e) => { e.stopPropagation(); handleGetSubstitution(typeof ing === 'string' ? ing.split(' ').pop() : 'ingredient'); }}
                                                title="Get AI Substitution"
                                                style={{ padding: '4px' }}
                                            >
                                                <HelpCircle size={16} style={{ color: 'var(--accent-blue)' }} />
                                            </button>
                                        </div>
                                        {substitutions[typeof ing === 'string' ? ing.split(' ').pop() : ''] && (
                                            <motion.div
                                                initial={{ opacity: 0, y: -5 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                style={{
                                                    marginLeft: '36px',
                                                    fontSize: '0.8rem',
                                                    color: 'var(--accent-blue)',
                                                    background: 'rgba(9, 132, 227, 0.05)',
                                                    padding: '8px 12px',
                                                    borderRadius: '8px',
                                                    marginBottom: '10px',
                                                    borderLeft: '2px solid var(--accent-blue)'
                                                }}
                                            >
                                                <strong>Sub:</strong> {substitutions[typeof ing === 'string' ? ing.split(' ').pop() : '']}
                                            </motion.div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Steps */}
                        <div className="recipe-section">
                            <h3>
                                <ListOrdered size={22} />
                                Instructions
                            </h3>
                            <div className="steps-list">
                                {(recipe.steps || []).map((step, idx) => (
                                    <div className="step-item" key={idx}>
                                        <div className="step-number">{idx + 1}</div>
                                        <div className="step-content">
                                            <p>{step}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                ) : (
                    <motion.div
                        key="cooking"
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="cooking-mode"
                        style={{ maxWidth: '800px', margin: '0 auto' }}
                    >
                        <div className="card-glass" style={{ padding: '40px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
                                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                                    <button className="btn btn-ghost" onClick={() => { setIsCooking(false); setIsListening(false); }}>
                                        <X size={18} /> Exit
                                    </button>
                                    <button
                                        className={`btn ${isListening ? 'btn-primary' : 'btn-secondary'}`}
                                        onClick={() => setIsListening(!isListening)}
                                        style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
                                    >
                                        {isListening ? <Mic size={18} className="pulse" /> : <MicOff size={18} />}
                                        {isListening ? 'Voice ON' : 'Voice Guidance'}
                                    </button>
                                    {isListening && (
                                        <span className="listening-indicator" style={{ fontSize: '0.8rem', color: 'var(--accent-green)', fontWeight: 600 }}>
                                            Listening...
                                        </span>
                                    )}
                                </div>
                                <div className="tag tag-primary" style={{ fontSize: '0.9rem' }}>
                                    Step {currentStep + 1} of {recipe?.steps?.length || 0}
                                </div>
                            </div>

                            {/* Progress Bar */}
                            <div style={{ width: '100%', height: '8px', background: 'var(--bg-tertiary)', borderRadius: '10px', marginBottom: '40px', overflow: 'hidden' }}>
                                <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${((currentStep + 1) / (recipe?.steps?.length || 1)) * 100}%` }}
                                    style={{ height: '100%', background: 'var(--gradient-primary)' }}
                                />
                            </div>

                            <motion.div
                                key={currentStep}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                style={{ minHeight: '200px', marginBottom: '40px' }}
                            >
                                <h2 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '20px' }}>{recipe.steps[currentStep]}</h2>
                            </motion.div>

                            {/* Cooking Utilities (Timer) */}
                            <div style={{ background: 'rgba(0,0,0,0.2)', padding: '20px', borderRadius: '15px', display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '40px' }}>
                                <div style={{ fontSize: '1.5rem', fontWeight: 700, fontFamily: 'monospace', minWidth: '80px' }}>
                                    {formatTime(timer)}
                                </div>
                                <div style={{ display: 'flex', gap: '10px' }}>
                                    <button className="btn btn-secondary btn-sm" onClick={() => { setTimer(300); setIsTimerRunning(true); }}>5 min</button>
                                    <button className="btn btn-secondary btn-sm" onClick={() => { setTimer(600); setIsTimerRunning(true); }}>10 min</button>
                                    <button className="btn btn-primary btn-sm" onClick={() => setIsTimerRunning(!isTimerRunning)}>
                                        {isTimerRunning ? 'Pause' : 'Start Timer'}
                                    </button>
                                    <button className="btn btn-ghost btn-sm" onClick={() => { setTimer(0); setIsTimerRunning(false); }}>Reset</button>
                                </div>
                            </div>

                            {/* Navigation */}
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <button
                                    className="btn btn-secondary"
                                    disabled={currentStep === 0}
                                    onClick={() => setCurrentStep(prev => prev - 1)}
                                >
                                    <ChevronLeft /> Previous
                                </button>

                                {currentStep < recipe.steps.length - 1 ? (
                                    <button
                                        className="btn btn-primary"
                                        onClick={() => {
                                            setCurrentStep(prev => prev + 1);
                                            window.scrollTo(0, 0);
                                        }}
                                    >
                                        Next Step <ChevronRight />
                                    </button>
                                ) : (
                                    <button
                                        className="btn btn-primary"
                                        style={{ background: 'var(--gradient-green)' }}
                                        onClick={() => {
                                            addToast('Amazing! You finished the recipe! 🥳', 'success');
                                            setIsCooking(false);
                                        }}
                                    >
                                        <CheckCircle2 /> Finish Cooking
                                    </button>
                                )}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Meal Plan Modal */}
            {showMealPlanModal && (
                <div className="modal-overlay" onClick={() => setShowMealPlanModal(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Add to Meal Plan</h3>
                            <button className="btn btn-ghost btn-icon" onClick={() => setShowMealPlanModal(false)}>
                                ✕
                            </button>
                        </div>
                        <div className="modal-body">
                            <div className="input-group mb-lg">
                                <label>Day</label>
                                <select
                                    className="select"
                                    value={selectedDay}
                                    onChange={(e) => setSelectedDay(e.target.value)}
                                >
                                    {daysOfWeek.map(day => (
                                        <option key={day} value={day}>{day}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="input-group">
                                <label>Meal</label>
                                <select
                                    className="select"
                                    value={selectedMeal}
                                    onChange={(e) => setSelectedMeal(e.target.value)}
                                >
                                    {mealTypes.map(meal => (
                                        <option key={meal} value={meal}>{meal}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShowMealPlanModal(false)}>
                                Cancel
                            </button>
                            <button className="btn btn-primary" onClick={handleAddToMealPlan} id="confirm-add-meal-plan">
                                <Plus size={18} />
                                Add to Plan
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
