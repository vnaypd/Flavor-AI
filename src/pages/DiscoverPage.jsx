import { useState } from 'react';
import { Search, Filter } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { dietaryOptions } from '../data/sampleRecipes';
import RecipeCard from '../components/RecipeCard';

export default function DiscoverPage() {
    const { state } = useApp();
    const [searchQuery, setSearchQuery] = useState('');
    const [activeFilter, setActiveFilter] = useState('all');
    const [cuisineFilter, setCuisineFilter] = useState('all');

    const allRecipes = [...state.recipes, ...state.generatedRecipes];

    const cuisines = [...new Set(allRecipes.map(r => r.cuisine).filter(Boolean))];

    const filteredRecipes = allRecipes.filter(recipe => {
        const matchesSearch = !searchQuery ||
            recipe.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            recipe.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
            recipe.ingredients?.some(i => i.toLowerCase().includes(searchQuery.toLowerCase()));

        const matchesDiet = activeFilter === 'all' ||
            recipe.dietary?.includes(activeFilter);

        const matchesCuisine = cuisineFilter === 'all' ||
            recipe.cuisine === cuisineFilter;

        return matchesSearch && matchesDiet && matchesCuisine;
    });

    return (
        <div className="page-container">
            <div className="page-header">
                <h2>
                    Discover <span className="accent">Recipes</span>
                </h2>
                <p>Browse and search through our collection of delicious recipes</p>
            </div>

            {/* Search Bar */}
            <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap' }}>
                <div className="input-group" style={{ flex: 1, minWidth: '280px' }}>
                    <div className="icon" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }}>
                        <Search size={18} />
                    </div>
                    <input
                        type="text"
                        className="input input-icon"
                        placeholder="Search recipes, ingredients, cuisines..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        id="recipe-search-input"
                    />
                </div>

                <select
                    className="select"
                    style={{ width: '180px' }}
                    value={cuisineFilter}
                    onChange={(e) => setCuisineFilter(e.target.value)}
                    id="cuisine-filter"
                >
                    <option value="all">All Cuisines</option>
                    {cuisines.map(c => (
                        <option key={c} value={c}>{c}</option>
                    ))}
                </select>
            </div>

            {/* Diet Filters */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', flexWrap: 'wrap' }}>
                <button
                    className={`diet-filter-btn ${activeFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setActiveFilter('all')}
                >
                    🍽️ All
                </button>
                {dietaryOptions.map(diet => (
                    <button
                        key={diet.id}
                        className={`diet-filter-btn ${activeFilter === diet.id ? 'active' : ''}`}
                        onClick={() => setActiveFilter(diet.id)}
                    >
                        <span className="emoji">{diet.emoji}</span>
                        {diet.label}
                    </button>
                ))}
            </div>

            {/* Results count */}
            <div style={{ marginBottom: '16px', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                <Filter size={14} style={{ display: 'inline', verticalAlign: 'middle', marginRight: '6px' }} />
                Showing {filteredRecipes.length} recipe{filteredRecipes.length !== 1 ? 's' : ''}
            </div>

            {/* Recipes Grid with Layout Animations */}
            <motion.div layout className="recipe-grid">
                <AnimatePresence mode="popLayout">
                    {filteredRecipes.length > 0 ? (
                        filteredRecipes.map(recipe => (
                            <RecipeCard key={recipe.id} recipe={recipe} />
                        ))
                    ) : (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="empty-state"
                            style={{ gridColumn: '1 / -1' }}
                        >
                            <div className="empty-icon">🔍</div>
                            <h3>No recipes found</h3>
                            <p>Try adjusting your search or filters to find something delicious</p>
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>
        </div>
    );
}
