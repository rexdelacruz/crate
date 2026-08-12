import "./Switch.css";

function Switch({ mode, onChange}) {
    return (
        <div className="switch" role="tablist" aria-label="Mode">
            <button
                role="tab"
                aria-selected={mode === 'A'}
                className={`switch-option ${mode === 'A' ? 'is-active' : ''}`}
                onClick={() => onChange('A')}
            >
                Genre → Artist
            </button>
            <button
                role="tab"
                aria-selected={mode === 'B'}
                className={`switch-option ${mode === 'B' ? 'is-active' : ''}`}
                onClick={() => onChange('B')}
            >
                Song → Tag
            </button>
        </div>
    );
}

export default Switch;