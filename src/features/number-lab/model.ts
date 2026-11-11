/** Original, deterministic grade-five exercises. No student information is stored here. */
export const TOPICS = [
  { id: 'multiples', title: 'Wielokrotności', description: 'Mnożenie, dodatnie wielokrotności i zero.' },
  { id: 'divisors', title: 'Dzielniki', description: 'Dzielenie bez reszty i pełne zbiory dzielników.' },
  { id: 'div2', title: 'Podzielność przez 2', description: 'Sprawdź cyfrę jedności.' },
  { id: 'div3', title: 'Podzielność przez 3', description: 'Sprawdź sumę cyfr.' },
  { id: 'div4', title: 'Podzielność przez 4', description: 'Sprawdź liczbę utworzoną z dwóch ostatnich cyfr.' },
  { id: 'div5', title: 'Podzielność przez 5', description: 'Sprawdź cyfrę jedności.' },
  { id: 'div9', title: 'Podzielność przez 9', description: 'Sprawdź sumę cyfr.' },
  { id: 'div10', title: 'Podzielność przez 10', description: 'Sprawdź cyfrę jedności.' },
  { id: 'div100', title: 'Podzielność przez 100', description: 'Sprawdź dwie ostatnie cyfry.' },
  { id: 'primes', title: 'Pierwsze i złożone', description: 'Ile dodatnich dzielników ma liczba?' },
  { id: 'factors', title: 'Czynniki pierwsze', description: 'Każdy czynnik musi być liczbą pierwszą.' },
  { id: 'gcd', title: 'NWD', description: 'Największy wspólny dzielnik dwóch liczb.' },
  { id: 'lcm', title: 'NWW', description: 'Najmniejsza dodatnia wspólna wielokrotność.' },
] as const;
export type TopicId = typeof TOPICS[number]['id'];
export type Task = {
  id: string; topic: TopicId; difficulty: 1 | 2 | 3; prompt: string;
  hint: string; explanation: string; answer: string;
  kind: 'number' | 'set' | 'factors' | 'choice'; options?: string[];
};
export type AttemptHistory = { taskId: string; correct: boolean; hintUsed?: boolean };
export type AnswerGrade = { correct: boolean; points: number; maxPoints: number; errorTag: string | null; feedback: string };

export function positiveDivisors(n: number): number[] {
  if (!Number.isSafeInteger(n) || n < 1) return [];
  const values: number[] = [];
  for (let k = 1; k <= n; k++) if (n % k === 0) values.push(k);
  return values;
}
export function primeFactors(n: number): number[] {
  if (!Number.isSafeInteger(n) || n < 2) return [];
  const factors: number[] = [];
  for (let k = 2; k * k <= n; k++) while (n % k === 0) { factors.push(k); n /= k; }
  if (n > 1) factors.push(n);
  return factors;
}
export function gcd(a: number, b: number): number {
  a = Math.abs(a); b = Math.abs(b);
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b)) return 0;
  while (b) { const rest = a % b; a = b; b = rest; }
  return a;
}
export function lcm(a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : Math.abs(a * b) / gcd(a, b);
}

function buildBank(): Task[] {
  const bank: Task[] = [];
  const add = (topic: TopicId, kind: Task['kind'], prompt: string, answer: string | number, hint: string, explanation: string, difficulty: Task['difficulty'] = 1, options?: string[]) => {
    bank.push({ id: `${topic}-${String(bank.filter(t => t.topic === topic).length + 1).padStart(3, '0')}`, topic, kind, prompt, answer: String(answer), hint, explanation, difficulty, ...(options ? { options } : {}) });
  };
  add('multiples', 'choice', 'Czy 0 jest wielokrotnością liczby 7?', 'Tak', 'Pomyśl o mnożeniu przez zero.', 'Tak: 7 × 0 = 0. Zero jest wielokrotnością każdej dodatniej liczby naturalnej.', 1, ['Tak', 'Nie']);
  add('divisors', 'choice', 'Czy 0 jest dzielnikiem liczby 7?', 'Nie', 'Czy wolno dzielić przez zero?', 'Nie. Nie dzielimy przez zero, więc zero nie jest dzielnikiem liczby 7.', 1, ['Tak', 'Nie']);
  for (let n = 2; n <= 12; n++) {
    add('multiples', 'set', `Wypisz cztery najmniejsze dodatnie wielokrotności liczby ${n}.`, [n, 2*n, 3*n, 4*n].join(', '), 'Pomnóż liczbę kolejno przez 1, 2, 3 i 4.', `${n} × 1, ${n} × 2, ${n} × 3, ${n} × 4. W tym zadaniu zero pomijamy: szukamy dodatnich liczb.`);
    add('multiples', 'number', `Jaka jest najmniejsza wielokrotność liczby ${n}, która jest większa od ${n*5+1}?`, 6*n, 'Szukaj kolejnych wyników mnożenia.', `${n} × 5 = ${5*n}, a ${n} × 6 = ${6*n}.`, 2);
    add('multiples', 'number', `W pudełku ${n <= 4 ? "mieszczą się" : "mieści się"} ${n} ${n <= 4 ? "kredki" : "kredek"}. Ile kredek jest w ${n+2} pełnych pudełkach?`, n*(n+2), 'Liczba pudełek razy liczba kredek w pudełku.', `${n} × ${n+2} = ${n*(n+2)}.`);
  }
  for (const [index, n] of [1, 6, 8, 10, 12, 15, 16, 18, 20, 24, 28, 30, 36, 40, 42, 48].entries()) {
    const divisors = positiveDivisors(n);
    add('divisors', 'set', `Wypisz wszystkie dodatnie dzielniki liczby ${n}.`, divisors.join(', '), 'Łącz dzielniki w pary. Zacznij od 1 i samej liczby.', `Dzielniki to: ${divisors.join(', ')}. Każdy daje wynik dzielenia bez reszty.`, n > 20 ? 2 : 1);
    // Preserve existing IDs for unchanged questions; changed answer types get new IDs.
    bank[bank.length - 1].id = `divisors-${String(index * 2 + 2).padStart(3, '0')}`;
    if (n > 1) {
      add('divisors', 'set', `Rozdziel ${n} klocków do pudełek tak, żeby w każdym było tyle samo klocków i żaden nie został. Ilu pudełek możesz użyć? Wypisz wszystkie możliwości. Każde użyte pudełko musi zawierać przynajmniej jeden klocek.`, divisors.join(', '), 'Sprawdź, przez jakie liczby można podzielić liczbę klocków bez reszty. Możesz też użyć jednego pudełka albo wkładać po jednym klocku do każdego.', `Możesz użyć ${divisors.join(', ')} pudełek. To wszystkie dodatnie dzielniki liczby ${n}.`, 2);
      bank[bank.length - 1].id = `divisors-boxes-${n}-v2`;
    }
  }
  const rules: Record<number, string> = {
    2: 'Ostatnia cyfra to 0, 2, 4, 6 lub 8.', 3: 'Suma cyfr musi być podzielna przez 3.',
    4: 'Liczba utworzona z dwóch ostatnich cyfr musi być podzielna przez 4. Nie sumujemy tych cyfr.',
    5: 'Ostatnia cyfra to 0 lub 5.', 9: 'Suma cyfr musi być podzielna przez 9.',
    10: 'Ostatnia cyfra to 0.', 100: 'Dwie ostatnie cyfry to 00.',
  };
  for (const d of [2,3,4,5,9,10,100]) {
    const topic = `div${d}` as TopicId;
    if (d === 4) {
      add(topic, 'choice', 'Czy liczba 312 jest podzielna przez 4?', 'Tak', rules[d], 'Tak: dwie ostatnie cyfry tworzą liczbę 12, a 12 : 4 = 3. Nie dodajemy 1 + 2.', 2, ['Tak', 'Nie']);
      add(topic, 'choice', 'Aby sprawdzić podzielność 724 przez 4, co należy sprawdzić?', 'Czy 24 jest podzielne przez 4', rules[d], 'Badamy liczbę 24, utworzoną z dwóch ostatnich cyfr. 24 : 4 = 6, więc 724 jest podzielne przez 4.', 2, ['Czy 24 jest podzielne przez 4', 'Czy 2 + 4 jest podzielne przez 4', 'Czy 7 + 2 + 4 jest podzielne przez 4']);
    }
    for (let i = 0; i < 12; i++) {
      const n = i === 0 ? ({2:172,3:942,4:0,5:738,9:942,10:2030,100:2030}[d]!) : (d* (11+i) + (i%2));
      add(topic, 'choice', `Czy liczba ${n} jest podzielna przez ${d}?`, n%d===0 ? 'Tak' : 'Nie', rules[d], n%d===0 ? `${n} = ${d} × ${n/d}, więc dzielenie jest bez reszty.` : `${n} : ${d} daje resztę ${n%d}. ${rules[d]}`, 1, ['Tak','Nie']);
      const base = 100 + i*20;
      const candidates = [base,base+1,base+4,base+5,base+8,base+9,base+10];
      const matches = candidates.filter(x=>x%d===0);
      // Include a guaranteed match and keep the displayed set unique.
      const values = [...new Set([...candidates, d*(10+i)])].sort((a,b)=>a-b);
      add(topic, 'set', `Wybierz wszystkie liczby podzielne przez ${d}: ${values.join(', ')}.`, [...new Set([...matches,d*(10+i)])].sort((a,b)=>a-b).join(', '), rules[d], `Warunek spełniają: ${values.filter(x=>x%d===0).join(', ')}. ${rules[d]}`, 2);
    }
    for (let i = 1; i <= 10; i++) {
      // Place the missing digit in the tens column for /100 so all tasks have a solution.
      const prefix = d===100 ? i : d*i;
      const digits = Array.from({length:10},(_,x)=>x).filter(x => (d===100 ? prefix*100+x*10 : prefix*10+x)%d===0);
      const display = d===100 ? `${prefix}□0` : `${prefix}□`;
      add(topic, 'set', `Jakie cyfry można wpisać w □, aby liczba ${display} była podzielna przez ${d}? Wypisz wszystkie.`, digits.join(', '), rules[d], `Pasujące cyfry: ${digits.join(', ')}. ${rules[d]}`, 3);
    }
  }
  for (const n of [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,17,19,21,23,25,27,29,31,33,35,37,39,41,49,51,53]) {
    const prime = n>=2 && positiveDivisors(n).length===2;
    add('primes', 'choice', `Liczba ${n} jest…`, n<2 ? 'Ani pierwsza, ani złożona' : prime ? 'Pierwsza' : 'Złożona', 'Liczba pierwsza ma dokładnie dwa dodatnie dzielniki. Liczba złożona ma ich więcej niż dwa.', n<2 ? '0 i 1 nie są ani liczbami pierwszymi, ani złożonymi.' : prime ? `Dodatnie dzielniki ${n} to tylko 1 i ${n}.` : `${n} ma więcej niż dwa dodatnie dzielniki: ${positiveDivisors(n).join(', ')}.`, n>30 ? 2 : 1, ['Pierwsza','Złożona','Ani pierwsza, ani złożona']);
  }
  for (const n of [8,12,18,20,24,28,30,32,36,40,42,44,45,48,50,54,56,60,63,64,66,70,72,75,80,81,84,90,96,100,108,120,144,180,210,225]) {
    const factors = primeFactors(n).join(' × ');
    add('factors','factors',`Rozłóż ${n} na czynniki pierwsze.`,factors,'Dziel przez najmniejszą pasującą liczbę pierwszą, aż zostanie 1. W odpowiedzi nie zapisuj 1; zachowaj każde powtórzenie czynnika.',`${n} = ${factors}. Każdy zapisany czynnik jest pierwszy.`, n>60 ? 3 : n>24 ? 2 : 1);
  }
  const pairs = [[8,12],[12,18],[15,20],[16,24],[18,30],[21,28],[24,36],[27,45],[28,42],[30,48],[32,40],[36,54],[7,9],[6,18],[9,9]];
  for (const [a,b] of pairs) {
    const g=gcd(a,b), l=lcm(a,b);
    add('gcd','number',`Oblicz NWD(${a}, ${b}).`,g,'Szukaj największej liczby, przez którą obie liczby dzielą się bez reszty.',`Wspólne dodatnie dzielniki: ${positiveDivisors(a).filter(x=>b%x===0).join(', ')}. Największy to ${g}.`,2);
    add('gcd','number',`Mamy ${a} niebieskich i ${b} zielonych koralików. Ile najwięcej identycznych zestawów można zrobić, zużywając wszystkie koraliki? Każdy zestaw ma mieć tyle samo koralików każdego koloru.`,g,'Liczba zestawów musi dzielić obie liczby koralików.',`NWD(${a}, ${b}) = ${g}. W zestawie: ${a/g} niebieskich i ${b/g} zielonych.`,3);
    add('gcd','number',`Wstążki długości ${a} cm i ${b} cm tniemy bez resztek na jednakowe kawałki. Jaka jest największa możliwa długość kawałka w cm?`,g,'Długość kawałka jest wspólnym dzielnikiem długości wstążek.',`Największa długość to NWD(${a}, ${b}) = ${g} cm.`,3);
    add('lcm','number',`Oblicz NWW(${a}, ${b}).`,l,'Szukaj najmniejszej dodatniej liczby, która jest wielokrotnością obu liczb.',`${l} = ${a} × ${l/a} = ${b} × ${l/b}. To pierwsza dodatnia wspólna wielokrotność.`,2);
    add('lcm','number',`Dwie lampki mignęły teraz razem. Jedna miga co ${a} sekund, druga co ${b} sekund. Za ile sekund znów migną razem po raz pierwszy?`,l,'Zapisz dodatnie wielokrotności obu okresów migania.',`Pierwszy wspólny moment to NWW(${a}, ${b}) = ${l} sekund.`,3);
    add('lcm','number',`Naklejki są sprzedawane w paczkach po ${a} albo po ${b} sztuk. Jaka jest najmniejsza dodatnia liczba naklejek, którą da się kupić zarówno w pełnych paczkach pierwszego, jak i drugiego rodzaju?`,l,'Szukaj wspólnej wielokrotności, większej od zera.',`NWW(${a}, ${b}) = ${l}: ${l/a} paczek po ${a} lub ${l/b} paczek po ${b}.`,3);
  }
  return bank;
}
export const TASKS: readonly Task[] = buildBank();

export function parseFactors(raw: string): number[] | null {
  if (raw.length>200) return null;
  const tokens=raw.trim().replace(/[×xX·]/g,'*').split('*');
  const result: number[]=[];
  for (const token of tokens) {
    const match=token.trim().match(/^(\d{1,5})(?:\s*\^\s*(\d{1,2}))?$/);
    if (!match) return null;
    const base=Number(match[1]), exponent=Number(match[2]??1);
    if (base<2 || primeFactors(base).length!==1 || exponent<1 || exponent>20 || result.length+exponent>40) return null;
    result.push(...Array(exponent).fill(base));
  }
  return result.sort((a,b)=>a-b);
}
export function parseSet(raw: string): number[] | null {
  if (raw.length>300 || !raw.trim()) return null;
  const text=raw.trim().replace(/^\{(.*)\}$/, '$1').trim();
  if (!/^\d+(?:\s*[,;]\s*\d+|\s+\d+)*$/.test(text)) return null;
  const values=text.split(/[\s,;]+/).map(Number);
  if (values.some(v=>!Number.isSafeInteger(v)) || new Set(values).size!==values.length) return null;
  return values.sort((a,b)=>a-b);
}
export function gradeAnswer(task: Task, raw: string): AnswerGrade {
  let correct=false, valid=true;
  if (task.kind==='factors' || task.kind==='set') {
    const parse=task.kind==='factors' ? parseFactors : parseSet;
    const actual=parse(raw), expected=parse(task.answer);
    valid=actual!==null||(task.kind==='factors'&&factorSyntax(raw));
    correct=valid && JSON.stringify(actual)===JSON.stringify(expected);
  } else if (task.kind==='number') {
    valid=/^\d+$/.test(raw.trim()) && Number.isSafeInteger(Number(raw));
    correct=valid && Number(raw)===Number(task.answer);
  } else correct=raw.trim().toLocaleLowerCase('pl')===task.answer.toLocaleLowerCase('pl');
  return { correct, points: correct ? 1 : 0, maxPoints: 1, errorTag: correct ? null : !valid ? `${task.topic}:format` : `${task.topic}:incorrect`, feedback: correct ? `Dobrze. ${task.explanation}` : !valid ? task.kind==='factors' ? 'Zapisz iloczyn samych liczb pierwszych, np. 2 × 2 × 3 lub 2^2 × 3. Nie dodawaj 1.' : 'Wpisz liczby naturalne. W zbiorze rozdziel je przecinkami i nie powtarzaj liczb.' : `Poprawna odpowiedź: ${task.answer}. ${task.explanation}` };
}

/** Practice prioritizes observed errors; never interprets unseen topics as mastered. */
export function selectTasks(topic: TopicId | 'all', mode: 'practice' | 'check', history: readonly AttemptHistory[] = []): Task[] {
  const attempts=new Map<string,AttemptHistory[]>();
  for (const h of history) { const list=attempts.get(h.taskId)??[]; list.push(h); attempts.set(h.taskId,list); }
  const priority: TopicId[]=['div4','factors','multiples','divisors','lcm','gcd','primes','div3','div9','div2','div5','div10','div100'];
  const candidates=TASKS.filter(t=>topic==='all'||t.topic===topic);
  const rank=(t:Task) => {
    const previous=attempts.get(t.id)??[];
    return previous.length===0 ? 0 : previous.at(-1)!.correct && !previous.at(-1)!.hintUsed ? 3 : 1;
  };
  const sorted=[...candidates].sort((a,b)=>rank(a)-rank(b)||priority.indexOf(a.topic)-priority.indexOf(b.topic)||a.id.localeCompare(b.id));
  if (topic!=='all') return sorted.slice(0,mode==='practice'?8:13);
  const weakness=(id:TopicId)=>history.filter(h=>TASKS.some(t=>t.id===h.taskId&&t.topic===id)).reduce((n,h)=>n+(!h.correct||h.hintUsed?1:-0.25),0);
  const topics=[...priority].sort((a,b)=>weakness(b)-weakness(a)||priority.indexOf(a)-priority.indexOf(b));
  return topics.slice(0,mode==='check'?13:8).map(id=>sorted.find(t=>t.topic===id)!);
}

export function factorSyntax(answer:string):boolean {
  return answer.length<=200&&/^\s*\d+(?:\s*\^\s*\d+)?(?:\s*[*×xX·]\s*\d+(?:\s*\^\s*\d+)?)*\s*$/.test(answer);
}
