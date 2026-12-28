import {createContext,useContext,useEffect,useMemo} from 'react';
import * as THREE from 'three';
export const MaquetteSunContext=createContext({x:-.5,y:.8,z:-.4});
/** Maximum drawn parapet height (m) for the 3D facade preview. User-set parapet heights
 * stay untouched for planning/shading calculations; the drawn shell is capped so the
 * parapet reads as a slim coping instead of a bulky band. */
export const FACADE_PARAPET_MAX=0.42;
export const visualParapetHeight=(wallHeight:number)=>Math.min(Math.max(0,wallHeight),FACADE_PARAPET_MAX);
/** Stable, neutral face shading used only by the design canvas, not delivery rendering.
 * Works for boxes, pitched walls and extruded footprints without changing geometry groups.
 *
 * `facadeHeight` (metres) turns on a clean modern factory facade derived from the supplied
 * aerial reference: warm beige flat metal panels, a dark grey base course with a thin light-blue
 * accent line, white projecting pilasters dividing the bays, one tall continuous ribbon window
 * with dark aluminium frames, and a white fascia/coping edged by a second thin blue accent
 * stripe. Every detail (panel seams, frames, glazing reflections, stripes, drop shadows) is
 * procedural, so geometry, camera and proportions stay untouched. `groundY` is the local-space
 * Y of the ground (0 for flat shells, -3.5 for pitched meshes). The parapet band above the
 * ribbon window is a neutral light grey (mid-tone of the user-marked colours). Pass 0 facadeHeight to keep the
 * plain massing (shading-only / annex solids). Facade mix is roughly 7:2:1 glass:beige:grey with
 * large low-contrast glazing panes,
 * with a pure white coping. White pilasters run only through the glazing band and end on a
 * white sill band of the same width above the beige wall.
 */
export function MaquetteWallMaterial({doubleSide=false,shading=false,opacity=1,facadeHeight=0,groundY=0}:{
 doubleSide?:boolean;shading?:boolean;opacity?:number;facadeHeight?:number;groundY?:number;
}) {
 const sun=useContext(MaquetteSunContext);
 const material=useMemo(()=>{
  const m=new THREE.MeshBasicMaterial({color:'#ffffff',toneMapped:false,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1,side:doubleSide?THREE.DoubleSide:THREE.FrontSide,transparent:opacity<1,opacity});
  m.onBeforeCompile=shader=>{
   shader.uniforms.studySun={value:new THREE.Vector3(sun.x,sun.y,sun.z).normalize()};
   shader.uniforms.studyLight={value:new THREE.Color(shading?'#aeb6c0':'#dededb')};
   shader.uniforms.studyDark={value:new THREE.Color(shading?'#7d8692':'#a2a4a2')};
   shader.uniforms.studyTop={value:new THREE.Color(shading?'#c5ccd4':'#fafbf9')};
   shader.uniforms.studyWallHeight={value:facadeHeight};
   shader.uniforms.studyGroundY={value:groundY};
   // Facade palette (sRGB hex → linear working colour space, output converted back on screen).
    shader.uniforms.studyClad={value:new THREE.Color('#d8dde0')};
    shader.uniforms.studyCladShade={value:new THREE.Color('#aeb5bb')};
    shader.uniforms.studyBase={value:new THREE.Color('#59666f')};
    shader.uniforms.studyBaseShade={value:new THREE.Color('#414c55')};
    shader.uniforms.studyPilaster={value:new THREE.Color('#eceeef')};
    shader.uniforms.studyPilasterShade={value:new THREE.Color('#c9cfd3')};
    shader.uniforms.studyFascia={value:new THREE.Color('#e8ebed')};
    shader.uniforms.studyFasciaShade={value:new THREE.Color('#c6ccd0')};
    shader.uniforms.studyStripe={value:new THREE.Color('#6f8fa6')};
    shader.uniforms.studyStripeShade={value:new THREE.Color('#4a6376')};
    shader.uniforms.studyGlassSky={value:new THREE.Color('#6f8fa6')};
    shader.uniforms.studyGlassDeep={value:new THREE.Color('#293b4a')};
    shader.uniforms.studyFrame={value:new THREE.Color('#31414e')};
    shader.uniforms.studyFrameShade={value:new THREE.Color('#1f2c36')};
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vStudyNormal;\nvarying vec3 vLocalNormal;\nvarying vec3 vLocalPos;\nvarying float vLocalY;').replace('void main() {','void main() {\nvStudyNormal=mat3(modelMatrix)*normal;\nvLocalNormal=normal;\nvLocalPos=position;\nvLocalY=position.y;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vStudyNormal;\nvarying vec3 vLocalNormal;\nvarying vec3 vLocalPos;\nvarying float vLocalY;\nuniform vec3 studySun;\nuniform vec3 studyLight;\nuniform vec3 studyDark;\nuniform vec3 studyTop;\nuniform float studyWallHeight;\nuniform float studyGroundY;\nuniform vec3 studyClad;\nuniform vec3 studyCladShade;\nuniform vec3 studyBase;\nuniform vec3 studyBaseShade;\nuniform vec3 studyPilaster;\nuniform vec3 studyPilasterShade;\nuniform vec3 studyFascia;\nuniform vec3 studyFasciaShade;\nuniform vec3 studyStripe;\nuniform vec3 studyStripeShade;\nuniform vec3 studyGlassSky;\nuniform vec3 studyGlassDeep;\nuniform vec3 studyFrame;\nuniform vec3 studyFrameShade;\nfloat studyJoint(float coord,float period,float halfWidth){\n float d=abs(fract(coord/period+0.5)-0.5)*period;\n float aa=max(fwidth(coord),1e-4);\n return 1.0-smoothstep(halfWidth,halfWidth+aa*1.4,d);\n}\nfloat studyGrain(vec2 p,float scale){\n p=floor(p*scale);\n return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);\n}').replace('#include <color_fragment>',`#include <color_fragment>
    vec3 studyNormal=normalize(vStudyNormal);
    #ifdef DOUBLE_SIDED
     studyNormal*=gl_FrontFacing?1.0:-1.0;
    #endif
    float studyExposure=clamp(0.5+0.5*dot(studyNormal,studySun),0.0,1.0);
    vec3 studyColor=mix(studyDark,studyLight,studyExposure);
    studyColor=mix(studyColor,studyTop,smoothstep(0.55,0.95,studyNormal.y));
    diffuseColor.rgb=studyColor;
    // Weathered concrete-roof grain (seen from above) for the aerial-view look.
    float studyTopMask=smoothstep(0.55,0.95,studyNormal.y);
    float studyRoofTone=0.91+0.11*studyGrain(vLocalPos.xz,0.55)+0.05*studyGrain(vLocalPos.xz,2.3);
    diffuseColor.rgb*=mix(1.0,studyRoofTone,studyTopMask);
    if(studyWallHeight>0.0){
      vec3 localN=normalize(vLocalNormal);
      float isWall=1.0-smoothstep(0.30,0.60,abs(localN.y));
      float H=studyWallHeight;
      float y=vLocalY-studyGroundY;
      vec3 tangent=(abs(localN.y)<0.5)?normalize(cross(localN,vec3(0.0,1.0,0.0))):vec3(1.0,0.0,0.0);
      float u=dot(vLocalPos,tangent);
      float fy=max(fwidth(y),1e-4);
      float fu=max(fwidth(u),1e-4);
      // Industrial-park facade from the aerial reference: light grey ribbed metal sheet,
      // dark grey base course, two rows of small multi-pane strip windows, blue-grey trims.
      vec3 clad=mix(studyCladShade,studyClad,studyExposure);
      vec3 baseC=mix(studyBaseShade,studyBase,studyExposure);
      vec3 pilaster=mix(studyPilasterShade,studyPilaster,studyExposure);
      vec3 fascia=mix(studyFasciaShade,studyFascia,studyExposure);
      vec3 stripe=mix(studyStripeShade,studyStripe,studyExposure);
      vec3 frame=mix(studyFrameShade,studyFrame,studyExposure);
      float rib=0.5+0.5*sin(u*6.2831853/0.20);
      clad*=0.982+0.028*studyGrain(vec2(u,y),22.0);
      clad*=0.972+0.028*rib;
      clad*=mix(1.0,0.955,max(studyJoint(u,1.2,0.008),studyJoint(y,1.0,0.008)));
      baseC*=0.96+0.06*studyGrain(vec2(u,y),12.0);
      baseC*=mix(1.0,0.90,studyJoint(u,1.2,0.005));
      pilaster*=0.99+0.02*studyGrain(vec2(u,y),20.0);
      float baseY=H*0.065;
      float baseLine0=H*0.065,baseLine1=H*0.074;
      vec3 wall=clad;
      float base=1.0-smoothstep(baseY-fy,baseY+fy,y);
      wall=mix(wall,baseC,base);
      float baseLine=smoothstep(baseLine0-fy,baseLine0+fy,y)*(1.0-smoothstep(baseLine1-fy,baseLine1+fy,y));
      wall=mix(wall,stripe,baseLine*0.85);
      // Thin light pilasters / panel joints every 6 m.
      float mp=abs(fract(u/6.0+0.5)-0.5)*6.0;
      float pier=(1.0-smoothstep(0.11-fu,0.11+fu,mp))*(1.0-base);
      wall=mix(wall,pilaster,pier*0.65);
      // Two rows of small strip windows (lower + upper), each broken into narrow panes.
      float row1=smoothstep(H*0.24-fy,H*0.24+fy,y)*(1.0-smoothstep(H*0.38-fy,H*0.38+fy,y));
      float row2=smoothstep(H*0.56-fy,H*0.56+fy,y)*(1.0-smoothstep(H*0.70-fy,H*0.70+fy,y));
      float wMask=max(row1,row2)*(1.0-pier);
      float paneW=0.92;
      float mullD=abs(fract(u/paneW+0.5)-0.5)*paneW;
      float wMull=(1.0-smoothstep(0.016,0.016+fu*1.5,mullD))*wMask;
      float gyN=clamp((y-H*0.24)/(H*0.14),0.0,1.0);
      float sheen=0.5+0.5*sin((u*0.30+y*0.55)*1.4);
      float paneVar=studyGrain(vec2(floor(u/paneW),floor(y/(H*0.14))),1.0);
      float gl=clamp(0.12+0.28*studyExposure+0.25*gyN+0.05*sheen+0.10*(paneVar-0.5),0.0,1.0);
      vec3 glass=mix(studyGlassDeep,studyGlassSky,gl);
      wall=mix(wall,glass,wMask*0.96);
      wall=mix(wall,frame,wMull);
      // Eaves: blue-grey trim line and light grey parapet coping.
      float trim=smoothstep(H*0.93-fy,H*0.93+fy,y)*(1.0-smoothstep(H*0.955-fy,H*0.955+fy,y));
      wall=mix(wall,stripe,trim*0.9);
      float parapetMask=smoothstep(H*0.955-fy,H*0.955+fy,y);
      wall=mix(wall,fascia,parapetMask);
      float topSeam=smoothstep(H*0.992-fy,H*0.992+fy,y);
      wall=mix(wall,frame*0.85,topSeam*0.75);
      wall*=1.0-0.07*(1.0-smoothstep(0.0,0.25*H,y));
      diffuseColor.rgb=mix(diffuseColor.rgb,wall,isWall);
    }
   `);
  };
   m.customProgramCacheKey=()=>shading?'pvlane-sun-maquette-shading-v18':'pvlane-sun-maquette-v18';
  return m;
 },[doubleSide,shading,sun.x,sun.y,sun.z,facadeHeight,groundY]);
 useEffect(()=>()=>material.dispose(),[material]);
 return <primitive object={material} attach="material"/>;
}
