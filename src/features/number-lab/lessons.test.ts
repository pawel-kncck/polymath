import { describe, expect, it } from 'vitest';
import { LESSONS } from './lessons';
import { TOPICS, gcd, lcm, positiveDivisors, primeFactors } from './model';

describe('number lab worked lessons', () => {
  it('provides a brief rule and separately displayable steps, example and warning for every topic', () => {
    expect(Object.keys(LESSONS).sort()).toEqual(TOPICS.map(topic => topic.id).sort());
    for (const topic of TOPICS) {
      const lesson = LESSONS[topic.id];
      expect(lesson.title.length).toBeGreaterThan(0);
      expect(lesson.rule.length).toBeLessThan(170);
      expect(lesson.steps.length).toBeGreaterThanOrEqual(2);
      expect(lesson.steps.length).toBeLessThanOrEqual(3);
      expect(lesson.example).toMatch(/\d/);
      expect(lesson.pitfall.length).toBeGreaterThan(0);
    }
  });

  it('keeps the worked divisor, factor, NWD and NWW results mathematically consistent', () => {
    expect(LESSONS.divisors.example).toContain(positiveDivisors(18).join(', '));
    expect(LESSONS.factors.example).toContain(primeFactors(18).join(' × '));
    expect(LESSONS.gcd.example).toContain(`NWD(12, 18) = ${gcd(12, 18)}`);
    expect(LESSONS.lcm.example).toContain(`NWW(6, 9) = ${lcm(6, 9)}`);
  });

  it('addresses observed confusions explicitly', () => {
    expect(LESSONS.div4.example).toContain('16 : 4 = 4');
    expect(LESSONS.div4.pitfall).toContain('nie 1 + 6');
    expect(LESSONS.factors.pitfall).toContain('Nie pomijaj powtórzeń');
    expect(LESSONS.multiples.pitfall).toContain('Zero jest wielokrotnością');
    expect(LESSONS.divisors.pitfall).toContain('Nie dzielimy przez zero');
    expect(LESSONS.primes.pitfall).toContain('0 i 1 nie są ani pierwsze, ani złożone');
    expect(LESSONS.lcm.pitfall).toContain('Pomiń zero');
  });
});
