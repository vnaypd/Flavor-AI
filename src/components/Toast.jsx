import { useApp } from '../context/AppContext';
import { X } from 'lucide-react';
import { useEffect } from 'react';

export default function Toast() {
    const { state, dispatch } = useApp();

    useEffect(() => {
        if (state.toasts.length > 0) {
            const timer = setTimeout(() => {
                dispatch({ type: 'REMOVE_TOAST', payload: state.toasts[0].id });
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [state.toasts, dispatch]);

    if (state.toasts.length === 0) return null;

    return (
        <div className="toast-container">
            {state.toasts.map(toast => (
                <div key={toast.id} className={`toast ${toast.type}`}>
                    <span style={{ fontSize: '1.1rem' }}>
                        {toast.type === 'success' ? '✅' : toast.type === 'error' ? '❌' : 'ℹ️'}
                    </span>
                    <span style={{ flex: 1, fontSize: '0.9rem' }}>{toast.message}</span>
                    <button
                        onClick={() => dispatch({ type: 'REMOVE_TOAST', payload: toast.id })}
                        style={{ opacity: 0.5, display: 'flex' }}
                    >
                        <X size={16} />
                    </button>
                </div>
            ))}
        </div>
    );
}
