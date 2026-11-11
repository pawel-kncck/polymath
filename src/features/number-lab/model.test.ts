import { describe, expect, it } from 'vitest';
import { TOPICS, TASKS, gradeAnswer, selectTasks, positiveDivisors, primeFactors, gcd, lcm, parseFactors, parseSet } from './model';

describe('number lab original bank',()=>{
  it('asks for possible box counts as a set, excluding the single-block story',()=>{
    const tasks=TASKS.filter(t=>t.id.startsWith('divisors-boxes-'));
    expect(tasks).toHaveLength(15);
    for(const task of tasks) {
      const n=Number(task.prompt.match(/\d+/)![0]);
      expect(n).toBeGreaterThan(1);
      expect(task.kind).toBe('set');
      expect(parseSet(task.answer)).toEqual(positiveDivisors(n));
    }
    const twelve=tasks.find(t=>t.id==='divisors-boxes-12-v2')!;
    expect(gradeAnswer(twelve,'12, 6, 4, 3, 2, 1').correct).toBe(true);
    expect(gradeAnswer(twelve,'6').correct).toBe(false);
    expect(TASKS.find(t=>t.id==='divisors-010')?.prompt).toBe('Wypisz wszystkie dodatnie dzielniki liczby 12.');
    expect(TASKS.some(t=>t.prompt.includes('liczbę równolicznych grup'))).toBe(false);
  });
  it('uses correct Polish agreement for every crayon-box quantity',()=>{
    const tasks = TASKS.filter(t=>t.prompt.startsWith('W pudełku '));
    expect(tasks).toHaveLength(11);
    for (let n=2;n<=12;n++) {
      const opening = n<=4 ? `W pudełku mieszczą się ${n} kredki.` : `W pudełku mieści się ${n} kredek.`;
      expect(tasks.some(t=>t.prompt.startsWith(opening))).toBe(true);
    }
  });
  it('has at least thirty unique original exercises per topic and grades every canonical answer',()=>{
    expect(new Set(TASKS.map(t=>t.id)).size).toBe(TASKS.length);
    expect(new Set(TASKS.map(t=>t.prompt)).size).toBe(TASKS.length);
    for(const topic of TOPICS) expect(TASKS.filter(t=>t.topic===topic.id).length).toBeGreaterThanOrEqual(30);
    for(const task of TASKS) {
      expect(gradeAnswer(task,task.answer),task.id).toMatchObject({correct:true,points:1,maxPoints:1,errorTag:null});
      expect(gradeAnswer(task,'').correct,task.id).toBe(false);
      expect(task.hint.length).toBeGreaterThan(10);
      if(task.options) expect(task.options).toContain(task.answer);
    }
  });
  it('verifies all generated prime factor products and prime-only terms',()=>{
    for(const task of TASKS.filter(t=>t.topic==='factors')) {
      const n=Number(task.prompt.match(/\d+/)![0]);
      const factors=parseFactors(task.answer)!;
      expect(factors.reduce((a,b)=>a*b,1)).toBe(n);
      for(const factor of factors) expect(positiveDivisors(factor)).toHaveLength(2);
    }
  });
  it('verifies every divisibility task numerically including missing digits',()=>{
    for(const task of TASKS.filter(t=>/^div\d/.test(t.topic))) {
      const d=Number(task.topic.slice(3));
      if(task.prompt.startsWith('Aby sprawdzić')) {
        expect(task.answer).toBe('Czy 24 jest podzielne przez 4');
      } else if(task.kind==='choice') {
        const n=Number(task.prompt.match(/\d+/)![0]);
        expect(task.answer==='Tak').toBe(n%d===0);
      } else if(task.prompt.includes('□')) {
        const pattern=task.prompt.match(/\d+□0?/g)![0];
        const digits=Array.from({length:10},(_,i)=>i).filter(i=>Number(pattern.replace('□',String(i)))%d===0);
        expect(parseSet(task.answer)).toEqual(digits);
      } else {
        const displayed=task.prompt.split(': ')[1].replace(/\.$/,'');
        expect(parseSet(task.answer)).toEqual(parseSet(displayed)!.filter(n=>n%d===0));
      }
    }
  });
  it('checks gcd/lcm canonical arithmetic',()=>{
    for(const task of TASKS.filter(t=>/Oblicz NW/.test(t.prompt))) {
      const [a,b]=task.prompt.match(/\d+/g)!.map(Number);
      const expected=task.topic==='gcd' ? Math.max(...positiveDivisors(a).filter(x=>b%x===0)) : a*b/gcd(a,b);
      expect(Number(task.answer)).toBe(expected);
    }
  });
});

describe('number helpers',()=>{
  it('computes positive divisors, excluding zero',()=>{
    expect(positiveDivisors(1)).toEqual([1]);
    expect(positiveDivisors(12)).toEqual([1,2,3,4,6,12]);
    expect(positiveDivisors(0)).toEqual([]);
    expect(positiveDivisors(-2)).toEqual([]);
    expect(positiveDivisors(2.5)).toEqual([]);
  });
  it('preserves repeated prime factors',()=>{
    expect(primeFactors(8)).toEqual([2,2,2]);
    expect(primeFactors(90)).toEqual([2,3,3,5]);
    expect(primeFactors(13)).toEqual([13]);
    expect(primeFactors(1)).toEqual([]);
    expect(primeFactors(1.5)).toEqual([]);
  });
  it('computes gcd and lcm',()=>{
    expect(gcd(18,24)).toBe(6);
    expect(gcd(-18,24)).toBe(6);
    expect(gcd(0,7)).toBe(7);
    expect(gcd(1.5,2)).toBe(0);
    expect(lcm(18,24)).toBe(72);
    expect(lcm(0,4)).toBe(0);
    expect(lcm(7,5)).toBe(35);
  });
});

describe('safe grading',()=>{
  it('accepts unordered factors and bounded exponent notation',()=>{
    for(const raw of ['2 × 2 × 3','3*2*2','3 · 2^2','2x3x2','2 X 2 X 3']) expect(parseFactors(raw)).toEqual([2,2,3]);
    for(const raw of ['4*3','1*2*2*3','2^0','2^21','2^-1','2**2','2+2','eval(2)','', '2'.repeat(201)]) expect(parseFactors(raw)).toBeNull();
    expect(parseFactors('2^20 * 2^20 * 2')).toBeNull();
  });
  it('parses sets independent of order and rejects duplicates and malformed input',()=>{
    for(const raw of ['3, 1, 2','{1;2;3}','1 2 3']) expect(parseSet(raw)).toEqual([1,2,3]);
    for(const raw of ['1,1,2','1,,2','1,','-1,2','1.5,2','','9'.repeat(301)]) expect(parseSet(raw)).toBeNull();
  });
  it('distinguishes invalid form, wrong value and correct value',()=>{
    const factor=TASKS.find(t=>t.topic==='factors')!;
    expect(gradeAnswer(factor,'4*2')).toMatchObject({correct:false,points:0,errorTag:'factors:incorrect'});
    expect(gradeAnswer(factor,'2*2')).toMatchObject({correct:false,errorTag:'factors:incorrect'});
    expect(gradeAnswer(factor,'2^3')).toMatchObject({correct:true,points:1});
    const numeric=TASKS.find(t=>t.kind==='number')!;
    expect(gradeAnswer(numeric,`0${numeric.answer}`).correct).toBe(true);
    expect(gradeAnswer(numeric,'1e3').errorTag).toContain('format');
    expect(gradeAnswer(numeric,'999').correct).toBe(false);
    const choice=TASKS.find(t=>t.kind==='choice')!;
    expect(gradeAnswer(choice,choice.answer.toUpperCase()).correct).toBe(true);
  });
});

describe('deterministic task selection',()=>{
  it('diagnoses all thirteen areas without duplicates',()=>{
    const selected=selectTasks('all','check');
    expect(selected).toHaveLength(13);
    expect(new Set(selected.map(t=>t.topic)).size).toBe(13);
    expect(selectTasks('all','check')).toEqual(selected);
  });
  it('chooses eight practice tasks and prioritizes areas with observed errors',()=>{
    const first=TASKS.find(t=>t.topic==='div100')!;
    const selected=selectTasks('all','practice',[{taskId:first.id,correct:false}]);
    expect(selected).toHaveLength(8);
    expect(selected[0].topic).toBe('div100');
    expect(new Set(selected.map(t=>t.id)).size).toBe(8);
    expect(selected[0].id).not.toBe(first.id);
  });
  it('filters topic and avoids already successful questions where unseen questions exist',()=>{
    const first=selectTasks('factors','practice');
    expect(first.every(t=>t.topic==='factors')).toBe(true);
    expect(selectTasks('factors','check')).toHaveLength(13);
    const history=first.map(t=>({taskId:t.id,correct:true}));
    expect(selectTasks('factors','practice',history).every(t=>!history.some(h=>h.taskId===t.id))).toBe(true);
    expect(selectTasks('all','practice',[{taskId:'unknown',correct:false}])).toHaveLength(8);
  });
});
