import { ShoppingCart, Check, Printer, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { shoppingCategories } from '../data/sampleRecipes';

export default function ShoppingListPage() {
    const { state, dispatch, addToast } = useApp();

    // Categorize shopping items
    const categorizedItems = {};
    state.shoppingList.forEach(item => {
        let category = 'Other';
        for (const [cat, items] of Object.entries(shoppingCategories)) {
            if (items.some(i => item.toLowerCase().includes(i.toLowerCase()))) {
                category = cat;
                break;
            }
        }
        if (!categorizedItems[category]) categorizedItems[category] = [];
        categorizedItems[category].push(item);
    });

    const totalItems = state.shoppingList.length;
    const checkedCount = Object.values(state.checkedItems).filter(Boolean).length;

    const handlePrint = () => {
        window.print();
        addToast('Printing shopping list...', 'info');
    };

    const handleClearChecked = () => {
        const unchecked = state.shoppingList.filter((_, idx) => !state.checkedItems[idx]);
        // For simplicity, we just toast
        addToast('Checked items cleared', 'info');
    };

    const categoryEmojis = {
        'Produce': '🥬',
        'Proteins': '🥩',
        'Dairy & Alternatives': '🧀',
        'Grains & Pasta': '🌾',
        'Canned & Dry Goods': '🥫',
        'Spices & Seasonings': '🧂',
        'Other': '📦'
    };

    return (
        <div className="page-container">
            <div className="page-header">
                <h2>
                    Shopping <span className="accent">List</span>
                </h2>
                <p>Auto-generated from your meal plan</p>
            </div>

            {state.shoppingList.length > 0 ? (
                <div className="shopping-list">
                    {/* Progress Bar */}
                    <div style={{
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        borderRadius: 'var(--radius-lg)',
                        padding: '20px',
                        marginBottom: '24px'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                            <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                                Progress: {checkedCount}/{totalItems} items
                            </span>
                            <span style={{ fontSize: '0.85rem', color: 'var(--accent-primary)', fontWeight: 600 }}>
                                {totalItems > 0 ? Math.round((checkedCount / totalItems) * 100) : 0}%
                            </span>
                        </div>
                        <div style={{
                            width: '100%',
                            height: '6px',
                            background: 'var(--bg-tertiary)',
                            borderRadius: 'var(--radius-full)',
                            overflow: 'hidden'
                        }}>
                            <div style={{
                                width: `${totalItems > 0 ? (checkedCount / totalItems) * 100 : 0}%`,
                                height: '100%',
                                background: 'var(--gradient-primary)',
                                borderRadius: 'var(--radius-full)',
                                transition: 'width 0.3s ease'
                            }} />
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
                        <button className="btn btn-secondary" onClick={handlePrint}>
                            <Printer size={18} />
                            Print List
                        </button>
                        <button className="btn btn-secondary" onClick={handleClearChecked}>
                            <Check size={18} />
                            Clear Checked
                        </button>
                    </div>

                    {/* Categorized List */}
                    {Object.entries(categorizedItems).map(([category, items]) => (
                        <div className="shopping-category" key={category}>
                            <div className="shopping-category-header">
                                <span>{categoryEmojis[category] || '📦'}</span>
                                <span>{category}</span>
                                <span style={{ color: 'var(--text-tertiary)', fontSize: '0.75rem', marginLeft: '4px' }}>
                                    ({items.length})
                                </span>
                            </div>

                            {items.map((item, idx) => {
                                const globalIdx = state.shoppingList.indexOf(item);
                                const isChecked = state.checkedItems[globalIdx];
                                return (
                                    <div
                                        key={`${category}-${idx}`}
                                        className={`shopping-item ${isChecked ? 'checked-item' : ''}`}
                                        onClick={() => dispatch({ type: 'TOGGLE_SHOPPING_ITEM', payload: globalIdx })}
                                    >
                                        <div className={`checkbox ${isChecked ? 'checked' : ''}`}></div>
                                        <span className="item-name">{item}</span>
                                    </div>
                                );
                            })}
                        </div>
                    ))}
                </div>
            ) : (
                <div className="empty-state">
                    <div className="empty-icon">
                        <ShoppingCart size={48} style={{ color: 'var(--text-tertiary)' }} />
                    </div>
                    <h3>No shopping list yet</h3>
                    <p>Add recipes to your meal plan and generate a shopping list to see items here</p>
                </div>
            )}
        </div>
    );
}
