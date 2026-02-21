import { Heart, Clock, Users, Flame } from 'lucide-react';
import { motion } from 'framer-motion';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';

export default function RecipeCard({ recipe, showActions = true }) {
    const { state, dispatch, addToast } = useApp();
    const navigate = useNavigate();
    const isFavorited = state.favorites.some(f => f.id === recipe.id);

    const handleFavorite = (e) => {
        e.stopPropagation();
        if (isFavorited) {
            dispatch({ type: 'REMOVE_FROM_FAVORITES', payload: recipe.id });
            addToast('Removed from favorites', 'info');
        } else {
            dispatch({ type: 'ADD_TO_FAVORITES', payload: recipe });
            addToast('Added to favorites! ❤️', 'success');
        }
    };

    const handleClick = () => {
        dispatch({ type: 'SELECT_RECIPE', payload: recipe });
        navigate(`/recipe/${recipe.id}`);
    };

    return (
        <motion.div
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            whileHover={{ y: -8, scale: 1.02 }}
            transition={{
                duration: 0.4,
                ease: [0.23, 1, 0.32, 1],
                layout: { duration: 0.3 }
            }}
            className="recipe-card"
            onClick={handleClick}
            id={`recipe-card-${recipe.id}`}
        >
            {showActions && (
                <div className="recipe-card-actions">
                    <motion.button
                        whileTap={{ scale: 0.8 }}
                        className={isFavorited ? 'favorited' : ''}
                        onClick={handleFavorite}
                        title={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
                        id={`fav-btn-${recipe.id}`}
                    >
                        <Heart size={16} fill={isFavorited ? 'currentColor' : 'none'} />
                    </motion.button>
                </div>
            )}

            <div className="recipe-card-image">
                {recipe.image?.startsWith('http') ? (
                    <img
                        src={recipe.image}
                        alt={recipe.title}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={(e) => {
                            e.target.style.display = 'none';
                            e.target.parentElement.innerHTML = `<div style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-size: 3rem; background: var(--bg-tertiary); opacity: 0.5">${recipe.emoji || '🍽️'}</div>`;
                        }}
                    />
                ) : (
                    <div className="placeholder" style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '3rem', background: 'var(--bg-tertiary)', opacity: 0.5 }}>{recipe.emoji || '🍽️'}</div>
                )}
                {recipe.dietary?.length > 0 && (
                    <div className="recipe-card-badge">
                        <span className="tag tag-green" style={{ fontSize: '0.7rem' }}>
                            {recipe.dietary[0]}
                        </span>
                    </div>
                )}
            </div>

            <div className="recipe-card-body">
                <h3 className="recipe-card-title">{recipe.title}</h3>
                <p className="recipe-card-desc">{recipe.description}</p>

                <div className="recipe-card-meta">
                    <div className="recipe-meta-item">
                        <Clock size={16} />
                        {recipe.cookTime + (recipe.prepTime || 0)} min
                    </div>
                    <div className="recipe-meta-item">
                        <Users size={16} />
                        {recipe.servings} servings
                    </div>
                    <div className="recipe-meta-item">
                        <Flame size={16} />
                        {recipe.calories} cal
                    </div>
                </div>
            </div>
        </motion.div >
    );
}
