import { useState } from 'react';
import { Heart, MessageCircle, Share2, TrendingUp, Clock, Award } from 'lucide-react';
import { useApp } from '../context/AppContext';
import RecipeCard from '../components/RecipeCard';

export default function CommunityPage() {
    const { state, dispatch, addToast } = useApp();
    const [activeTab, setActiveTab] = useState('trending');
    const [shareModalOpen, setShareModalOpen] = useState(false);
    const [shareRecipe, setShareRecipe] = useState('');

    const tabs = [
        { id: 'trending', label: 'Trending', icon: TrendingUp },
        { id: 'latest', label: 'Latest', icon: Clock },
        { id: 'top', label: 'Top Rated', icon: Award }
    ];

    let displayRecipes = [...state.communityRecipes];
    if (activeTab === 'trending') {
        displayRecipes.sort((a, b) => b.likes - a.likes);
    } else if (activeTab === 'latest') {
        displayRecipes.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    } else if (activeTab === 'top') {
        displayRecipes.sort((a, b) => b.likes - a.likes);
    }

    const handleLike = (recipeId) => {
        dispatch({ type: 'LIKE_RECIPE', payload: recipeId });
    };

    const handleShareFromFavorites = () => {
        if (shareRecipe) {
            const recipe = state.favorites.find(r => r.id === shareRecipe);
            if (recipe) {
                dispatch({ type: 'SHARE_RECIPE', payload: recipe });
                addToast('Recipe shared with the community! 🌍', 'success');
                setShareModalOpen(false);
                setShareRecipe('');
            }
        }
    };

    return (
        <div className="page-container">
            <div className="page-header">
                <h2>
                    Recipe <span className="accent">Community</span>
                </h2>
                <p>Discover and share recipes with food lovers around the world</p>
            </div>

            {/* Header with tabs and share button */}
            <div className="community-header">
                <div className="community-tabs">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            className={`community-tab ${activeTab === tab.id ? 'active' : ''}`}
                            onClick={() => setActiveTab(tab.id)}
                            id={`community-tab-${tab.id}`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
                <button
                    className="btn btn-primary"
                    onClick={() => setShareModalOpen(true)}
                    id="share-recipe-community-btn"
                >
                    <Share2 size={18} />
                    Share a Recipe
                </button>
            </div>

            {/* Community Recipes */}
            {displayRecipes.map(recipe => (
                <div key={recipe.id} className="community-recipe-card">
                    <div className="community-card-author">
                        <div className="avatar">{recipe.author?.charAt(0) || '?'}</div>
                        <div>
                            <div className="author-name">{recipe.author || 'Anonymous'}</div>
                            <div className="author-time">{recipe.createdAt || 'Just now'}</div>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '16px', alignItems: 'start' }}>
                        <div style={{
                            width: '80px',
                            height: '80px',
                            borderRadius: 'var(--radius-md)',
                            background: 'var(--bg-tertiary)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '2.5rem',
                            flexShrink: 0,
                            overflow: 'hidden',
                            position: 'relative'
                        }}>
                            {recipe.image?.startsWith('http') ? (
                                <img
                                    src={recipe.image}
                                    alt={recipe.title}
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />
                            ) : (
                                recipe.image
                            )}
                        </div>
                        <div style={{ flex: 1 }}>
                            <h4 style={{ fontSize: '1.05rem', fontWeight: 700, marginBottom: '4px' }}>
                                {recipe.title}
                            </h4>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', lineHeight: 1.5 }}>
                                {recipe.description}
                            </p>
                            <div style={{ display: 'flex', gap: '8px', marginTop: '8px', flexWrap: 'wrap' }}>
                                {recipe.dietary?.map(d => (
                                    <span key={d} className="tag tag-green">{d}</span>
                                ))}
                                {recipe.cuisine && <span className="tag tag-purple">{recipe.cuisine}</span>}
                            </div>
                        </div>
                    </div>

                    <div className="community-card-footer">
                        <button
                            className="community-action"
                            onClick={() => handleLike(recipe.id)}
                        >
                            <Heart size={18} />
                            <span>{recipe.likes}</span>
                        </button>
                        <div className="community-action">
                            <MessageCircle size={18} />
                            <span>{recipe.comments} comments</span>
                        </div>
                        <button
                            className="community-action"
                            onClick={() => {
                                dispatch({ type: 'ADD_TO_FAVORITES', payload: recipe });
                                addToast('Saved to favorites!', 'success');
                            }}
                        >
                            <Share2 size={18} />
                            <span>Save</span>
                        </button>
                    </div>
                </div>
            ))}

            {displayRecipes.length === 0 && (
                <div className="empty-state">
                    <div className="empty-icon">🌍</div>
                    <h3>No community recipes yet</h3>
                    <p>Be the first to share a recipe with the community!</p>
                </div>
            )}

            {/* Share Modal */}
            {shareModalOpen && (
                <div className="modal-overlay" onClick={() => setShareModalOpen(false)}>
                    <div className="modal" onClick={(e) => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>Share a Recipe</h3>
                            <button className="btn btn-ghost btn-icon" onClick={() => setShareModalOpen(false)}>
                                ✕
                            </button>
                        </div>
                        <div className="modal-body">
                            {state.favorites.length > 0 ? (
                                <>
                                    <p style={{ marginBottom: '16px', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                                        Choose a recipe from your favorites to share with the community:
                                    </p>
                                    <div className="input-group">
                                        <label>Select Recipe</label>
                                        <select
                                            className="select"
                                            value={shareRecipe}
                                            onChange={(e) => setShareRecipe(e.target.value)}
                                        >
                                            <option value="">Choose a recipe...</option>
                                            {state.favorites.map(r => (
                                                <option key={r.id} value={r.id}>{r.title}</option>
                                            ))}
                                        </select>
                                    </div>
                                </>
                            ) : (
                                <p style={{ color: 'var(--text-secondary)', textAlign: 'center', padding: '24px' }}>
                                    Save some recipes to your favorites first, then share them with the community!
                                </p>
                            )}
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-secondary" onClick={() => setShareModalOpen(false)}>
                                Cancel
                            </button>
                            <button
                                className="btn btn-primary"
                                onClick={handleShareFromFavorites}
                                disabled={!shareRecipe}
                            >
                                <Share2 size={18} />
                                Share
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
