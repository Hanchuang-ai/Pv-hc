import {describe,expect,it} from 'vitest';
import {generation25,monthlyGeneration,MONTHLY_SHARE_PERCENT} from './electrical';

describe('monthlyGeneration',()=>{
 it('returns all twelve months in order and share adds up to 100%',()=>{
  const months=monthlyGeneration(1000,1200);
  expect(months.map(m=>m.month)).toEqual([1,2,3,4,5,6,7,8,9,10,11,12]);
  expect(months.reduce((sum,m)=>sum+m.share,0)).toBeCloseTo(100,8);
  expect([...MONTHLY_SHARE_PERCENT].reduce((sum,v)=>sum+v,0)).toBe(100);
 });
 it('sums to year-one generation and keeps daily averages',()=>{
  const months=monthlyGeneration(1234.5,1150);
  const yearOne=generation25(1234.5,1150).years[0].output;
  expect(Math.round(months.reduce((sum,m)=>sum+m.output,0)*100)).toBe(Math.round(yearOne*100));
  expect(months[0].daily).toBeCloseTo(months[0].output*10000/31,8);
 });
 it('handles zero capacity and identifies the seasonal peak',()=>{
  expect(monthlyGeneration(0,1200).every(m=>m.output===0&&m.daily===0)).toBe(true);
  const months=monthlyGeneration(500,1200);
  expect(months[11].share).toBeLessThan(months[6].share);
  expect(Math.max(...months.map(m=>m.share))).toBe(10);
 });
});
