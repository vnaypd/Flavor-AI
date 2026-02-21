import { useState } from 'react';
import { Save, Key, Palette, Scale, Info } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function SettingsPage() {
    const { state, dispatch, addToast } = useApp();
    const [apiKey, setApiKey] = useState(state.apiKey);
    const [geminiApiKey, setGeminiApiKey] = useState(state.geminiApiKey || '');
    const [showApiKey, setShowApiKey] = useState(false);
    const [showGeminiKey, setShowGeminiKey] = useState(false);

    const handleSaveApiKey = () => {
        dispatch({ type: 'SET_API_KEY', payload: apiKey });
        dispatch({ type: 'SET_GEMINI_API_KEY', payload: geminiApiKey });
        addToast('API keys saved successfully! 🔑', 'success');
    };

    const handleToggle = (setting) => {
        dispatch({
            type: 'UPDATE_SETTINGS',
            payload: { [setting]: !state.settings[setting] }
        });
    };

    return (
        <div className="page-container" style={{ maxWidth: '800px', margin: '0 auto' }}>
            <div className="page-header">
                <h2><span className="accent">App Settings</span></h2>
                <p>Configure your culinary experience</p>
            </div>

            <div className="settings-section">
                <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Key size={18} style={{ color: 'var(--accent-primary)' }} />
                    API Configuration
                </h3>

                <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: '24px' }}>
                    <div className="input-group" style={{ marginBottom: '16px' }}>
                        <label>OpenAI API Key</label>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <input
                                type={showApiKey ? 'text' : 'password'}
                                className="input"
                                placeholder="sk-..."
                                value={apiKey}
                                onChange={(e) => setApiKey(e.target.value)}
                            />
                            <button className="btn btn-secondary" onClick={() => setShowApiKey(!showApiKey)}>
                                {showApiKey ? 'Hide' : 'Show'}
                            </button>
                        </div>
                    </div>

                    <div className="input-group" style={{ marginBottom: '16px' }}>
                        <label>Google Gemini API Key (FREE & Recommended)</label>
                        <div style={{ display: 'flex', gap: '8px' }}>
                            <input
                                type={showGeminiKey ? 'text' : 'password'}
                                className="input"
                                placeholder="AIza..."
                                value={geminiApiKey}
                                onChange={(e) => setGeminiApiKey(e.target.value)}
                            />
                            <button className="btn btn-secondary" onClick={() => setShowGeminiKey(!showGeminiKey)}>
                                {showGeminiKey ? 'Hide' : 'Show'}
                            </button>
                        </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'start', gap: '8px', marginBottom: '24px' }}>
                        <Info size={14} style={{ color: 'var(--accent-blue)', marginTop: '2px', flexShrink: 0 }} />
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                            <strong>Why use Gemini?</strong> Gemini 1.5 Flash has a generous free tier.
                            If your OpenAI key gives a "Quota" error, Gemini is the perfect free alternative.
                        </p>
                    </div>

                    <button className="btn btn-primary" onClick={handleSaveApiKey} style={{ width: '100%' }}>
                        <Save size={18} /> Save API Keys
                    </button>
                </div>
            </div>

            <div className="settings-section">
                <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Palette size={18} style={{ color: 'var(--accent-purple)' }} />
                    Display
                </h3>
                <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-lg)', padding: '4px 20px' }}>
                    <div className="settings-row">
                        <div>
                            <div className="label">Dark Mode</div>
                            <div className="desc">Sleek dark interface</div>
                        </div>
                        <button className={`toggle ${state.settings.darkMode ? 'active' : ''}`} onClick={() => handleToggle('darkMode')} />
                    </div>
                </div>
            </div>
        </div>
    );
}
