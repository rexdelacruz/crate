import LogoMark from "./LogoMark";
import "./Disc.css";

function Disc({spinning}) {
    return (
        <div className="disc-wrap">
            <div className={`disc ${spinning ? 'is-spinning' : ''}`}>
                <div className="disc-grooves"/>
                <div className="disc-sheen"/>
                <div className="disc-label">
                    <span className="disc-logo">
                        <LogoMark size={26}/>
                    </span>
                </div>
            </div>
            <div className="disc-tonearm">
                <div className="disc-tonearm-bar"/>
                
            </div>
        </div>
    );
}

export default Disc;