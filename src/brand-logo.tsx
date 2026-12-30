import './brand.css';
import logo from './assets/pv-hc-logo.png';
import mark from './assets/pv-hc-mark.png';
let proEdition=false;
/** The pro app calls this before it renders, so every logo carries the PRO tag; the free app never does. */
export function markProEdition(){proEdition=true;}
export function BrandLogo({pro=proEdition}:{pro?:boolean}){
 return <span className="pv-hc-brand" role="img" aria-label={pro?'Pv-hc Pro':'Pv-hc'}><img className="pv-hc-logo" src={logo} alt="" draggable={false}/>{pro&&<span className="pv-hc-pro" aria-hidden="true">PRO</span>}</span>;
}
export function BrandMark(){return <img className="pv-hc-mark" src={mark} alt="Pv-hc" draggable={false}/>;}
