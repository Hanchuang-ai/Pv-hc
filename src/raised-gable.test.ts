import {winterRays} from './solar';
import {expect,it} from 'vitest';
import {autoLayout,type LayoutOptions} from './auto-layout';
import {defaultModule,geometry,valid} from './domain';
import {defaultRaised,raisedSides} from './raised-gable';
import {roofHeight} from './pitched-roof';

const roof={width:42,depth:42};
const options:LayoutOptions={module:defaultModule,portrait:true,tilt:20,edge:.5,gap:1,maxColumns:18,
 pitch:{kind:'gable',axis:'z',high:1,percent:100*Math.tan(Math.PI/36),eave:6},raisedGable:defaultRaised};
for(const axis of ['x','z'] as const)for(const reverse of [false,true])for(const basis of ['horizontal','roof'] as const){
 it('fits both slopes '+[axis,reverse,basis],()=>{
  const pitch={...options.pitch!,axis},o={...options,pitch,raisedGable:{...defaultRaised,reverse,basis}};
  const {arrays}=autoLayout(roof,[],o);
  const sign=(reverse?-1:1)*(axis==='x'?-1:1);
  expect(new Set(arrays.map(a=>Math.sign(a[axis]))).size).toBe(2);
  for(const a of arrays){
   expect(valid(a)).toBe(true);
   const g=geometry(a),front=a[axis]+sign*g.depth/2;
   expect(a.azimuth).toBe(axis==='x'?sign>0?90:270:sign>0?180:0);
   expect(g.tilt*180/Math.PI).toBeCloseTo(10+(basis==='roof'?5*Math.sign(a[axis])*sign:0));
   const h=roofHeight(roof,pitch,front,front);
   expect(g.panels[0].y-g.l/2*Math.sin(g.tilt)-h).toBeCloseTo(.05);
  }
 });
}
it('keeps the far slope outside the ridge shadow and allows manual gaps',()=>{
 const s=raisedSides(options);
 expect(s.back.gap).toBeGreaterThan(s.facing.gap);
 const o={...options,ridgeEdge:.05},back=autoLayout(roof,[],o).arrays.filter(a=>a.z<0);
 expect(Math.min(...back.map(a=>-a.z-geometry(a).depth/2))).toBeCloseTo(raisedSides(o).setback);
 expect(raisedSides({...o,spacingMode:'manual',rowGap:.7}).back.gap).toBe(.7);
});
it('rejects reverse tilt or interference and preserves flush mounting',()=>{
 for(const basis of ['horizontal','roof'] as const)expect(()=>autoLayout(roof,[],{...options,raisedGable:{...defaultRaised,basis,angle:2}})).toThrow();
 expect(autoLayout(roof,[],{...options,raisedGable:undefined}).arrays.every(a=>!a.seamRack)).toBe(true);
});

for(const reverse of [false,true])for(const basis of ['horizontal','roof'] as const){
 it('checks adjacent edges across the ridge at every winter minute '+[reverse,basis],()=>{
  const pitch={...options.pitch!,percent:8};
  const o={...options,pitch,shadowLatitude:31.3,ridgeEdge:.05,raisedGable:{...defaultRaised,angle:12,reverse,basis}};
  const {arrays}=autoLayout(roof,[],o);
  const bands=Array.from(new Map(arrays.map(a=>[a.z,a])).values()).sort((a,b)=>b.z-a.z);
  expect(bands.some(a=>a.z<0)).toBe(true);
  expect(bands.some(a=>a.z>0)).toBe(true);
  const edge=(a:typeof arrays[number],sign:number)=>{
   const g=geometry(a);
   return {z:a.z+sign*g.depth/2,y:g.panels[0].y-sign*(reverse?-1:1)*g.l*Math.sin(g.tilt)/2};
  };
  let clearance=Infinity;
  for(const sun of winterRays(31.3))for(let i=1;i<bands.length;i++){
   const south=edge(bands[i-1],-1),north=edge(bands[i],1);
   clearance=Math.min(clearance,north.y+(south.z-north.z)*sun.y/sun.z-south.y);
  }
  expect(clearance).toBeGreaterThanOrEqual(-1e-7);
 });
}
