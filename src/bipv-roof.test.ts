import {describe,expect,it} from 'vitest';
import {planLayout} from './layout-job';
import {applyRegionForm,initialRegionForm} from './region-form';
import {newRoof} from './roof-project';

describe('水泥顶屋面 BIPV',()=>{
 it('creates a flat concrete-roof BIPV region and clears the flag when switching away',()=>{
  const r=initialRegionForm(newRoof('水泥顶BIPV 1'),'bipv');
  expect(r.bipv).toBe(true);
  expect(r.pitch).toBeUndefined();
  expect(r.carport).toBeUndefined();
  expect(r.wallHeight).toBe(0);
  const flat=applyRegionForm(r,'flat');
  expect(flat.bipv).toBeUndefined();
  expect(flat.pitch).toBeUndefined();
 });
 it('marks layout arrays as BIPV so the square-tube supports are rendered',()=>{
  const r=initialRegionForm(newRoof('水泥顶BIPV 1'),'bipv');
  const result=planLayout({roofs:[r],edges:{edge:.6,ridge:.6}}).get(r.id);
  expect(result?.arrays.length).toBeGreaterThan(0);
  expect(result?.arrays.every(a=>a.bipv)).toBe(true);
 });
});
