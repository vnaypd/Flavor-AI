import { Heart } from 'lucide-react';
import { useApp } from '../context/AppContext';
import RecipeCard from '../components/RecipeCard';

export default function FavoritesPage() {
    const { state } = useApp();

    return (
        <div className="page-container">
            <div className="page-header">
                <h2>
                    My <span className="accent">Favorites</span>
                </h2>
                <p>Your personal collection of saved recipes</p>
            </div>

            {/* Stats */}
            {state.favorites.length > 0 && (
                <div style={{
                    display: 'flex',
                    gap: '16px',
                    marginBottom: '24px',
                    flexWrap: 'wrap'
                }}>
                    <div className="tag tag-primary" style={{ fontSize: '0.85rem', padding: '8px 16px' }}>
                        ❤️ {state.favorites.length} saved recipe{state.favorites.length !== 1 ? 's' : ''}
                    </div>
                    <div className="tag tag-green" style={{ fontSize: '0.85rem', padding: '8px 16px' }}>
                        🔥 {state.favorites.reduce((sum, r) => sum + (r.calories || 0), 0)} total calories
                    </div>
                </div>
            )}

            {/* Favorites Grid */}
            {state.favorites.length > 0 ? (
                <div className="recipe-grid">
                    {state.favorites.map(recipe => (
                        <RecipeCard key={recipe.id} recipe={recipe} />
                    ))}
                </div>
            ) : (
                <div className="empty-state">
                    <div className="empty-icon">
                        <Heart size={48} style={{ color: 'var(--text-tertiary)' }} />
                    </div>
                    <h3>No favorites yet</h3>
                    <p>Start adding recipes to your favorites by clicking the heart icon on any recipe card</p>
                </div>
            )}
        </div>
    );
}
