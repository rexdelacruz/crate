import LogoMark from "./LogoMark";
import "./Header.css";

function Header({rolls, saved}) {
    return (
        <header className="header">
            <div className="header-brand">
                <span className="header-logo">
                    <LogoMark size={37}/>
                </span>
                <span className="header-brand-mark">CRATE</span>
            </div>
            <span className="header-brand-sub">genre catalog</span>
            <div className="header-counter">
                <span className="header-counter-num">{rolls}</span> rolls ·{' '}
                <span className="header-counter-num">{saved}</span> in the crate
            </div>
        </header>
    );
}

export default Header;