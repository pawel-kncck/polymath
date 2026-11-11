import type { TopicId } from './model';

export type Lesson = {
  title: string;
  rule: string;
  steps: string[];
  example: string;
  pitfall: string;
};

/** Short rules and optional worked examples, shown separately in the notebook. */
export const LESSONS: Record<TopicId, Lesson> = {
  multiples: {
    title: 'Wielokrotności — mnożymy',
    rule: 'Wielokrotności liczby otrzymujesz, mnożąc ją przez 0, 1, 2, 3…',
    steps: ['Zacznij od mnożenia przez 0.', 'Dodawaj za każdym razem tę samą liczbę.', 'Jeśli zadanie prosi o wielokrotności większe od zera, pomiń zero.'],
    example: '6 × 0 = 0, 6 × 1 = 6, 6 × 2 = 12, 6 × 3 = 18. Wielokrotności 6 to 0, 6, 12, 18… Pierwsze trzy większe od zera: 6, 12, 18.',
    pitfall: 'Zero jest wielokrotnością, ale nie jest większe od zera. Wielokrotności dodatniej liczby jest nieskończenie wiele.',
  },
  divisors: {
    title: 'Dzielniki — dzielimy bez reszty',
    rule: 'Dzielnik to liczba, przez którą możesz podzielić daną liczbę bez reszty.',
    steps: ['Szukaj par liczb, których iloczyn daje daną liczbę.', 'Zapisz obie liczby z każdej pary.', 'Uporządkuj dzielniki od najmniejszego i usuń powtórzenia.'],
    example: '18 = 1 × 18 = 2 × 9 = 3 × 6. Dzielniki 18: 1, 2, 3, 6, 9, 18. Para 3 × 6 przypomina, żeby nie pominąć 6.',
    pitfall: '0 : 4 = 0, więc zero jest podzielne przez 4. Nie dzielimy przez zero. Nie wolno obliczać 7 : 0 — zero nie jest dzielnikiem 7. Każda liczba większa od zera ma dzielniki 1 i samą siebie; dla liczby 1 to ten sam dzielnik.',
  },
  div2: {
    title: 'Podzielność przez 2',
    rule: 'Liczba jest podzielna przez 2, gdy kończy się cyfrą 0, 2, 4, 6 lub 8.',
    steps: ['Sprawdź ostatnią cyfrę.', 'Jeśli jest parzysta, cała liczba jest podzielna przez 2.'],
    example: '146 kończy się cyfrą 6, więc 146 : 2 = 73 bez reszty. Liczba 147 nie jest podzielna przez 2.',
    pitfall: 'Liczy się ostatnia cyfra, nawet gdy pozostałe są nieparzyste.',
  },
  div3: {
    title: 'Podzielność przez 3',
    rule: 'Liczba jest podzielna przez 3, gdy suma jej cyfr jest podzielna przez 3.',
    steps: ['Dodaj wszystkie cyfry liczby.', 'Sprawdź, czy sumę można podzielić przez 3 bez reszty.'],
    example: 'Dla 123: 1 + 2 + 3 = 6. Ponieważ 6 : 3 = 2, liczba 123 jest podzielna przez 3. Dla 124 suma wynosi 7, więc odpowiedź brzmi: nie.',
    pitfall: 'Sprawdź sumę wszystkich cyfr, nie tylko ostatnią cyfrę.',
  },
  div4: {
    title: 'Podzielność przez 4',
    rule: 'Sprawdź liczbę utworzoną z dwóch ostatnich cyfr. Musi być podzielna przez 4.',
    steps: ['Odczytaj dwie ostatnie cyfry jako jedną liczbę.', 'Podziel tę liczbę przez 4. Brak reszty oznacza: tak.'],
    example: 'Dla 316 sprawdzamy 16: 16 : 4 = 4, więc 316 jest podzielne przez 4. Dla 314 sprawdzamy 14: zostaje reszta, więc nie.',
    pitfall: 'Nie dodawaj tych cyfr: w 316 sprawdzamy 16, a nie 1 + 6. Końcówka 00 też spełnia warunek. Liczbę jednocyfrową sprawdź w całości.',
  },
  div5: {
    title: 'Podzielność przez 5',
    rule: 'Liczba jest podzielna przez 5, gdy kończy się cyfrą 0 lub 5.',
    steps: ['Sprawdź ostatnią cyfrę.', 'Końcówka 0 lub 5 oznacza: tak. Każda inna oznacza: nie.'],
    example: '235 i 240 są podzielne przez 5. Liczba 253 nie jest — kończy się cyfrą 3.',
    pitfall: 'Sama obecność cyfry 5 nie wystarczy. Musi ona być na końcu, chyba że na końcu jest 0.',
  },
  div9: {
    title: 'Podzielność przez 9',
    rule: 'Liczba jest podzielna przez 9, gdy suma jej cyfr jest podzielna przez 9.',
    steps: ['Dodaj wszystkie cyfry.', 'Sprawdź, czy suma jest wielokrotnością 9: 0, 9, 18, 27…'],
    example: 'Dla 378: 3 + 7 + 8 = 18. Ponieważ 18 : 9 = 2, liczba 378 jest podzielna przez 9. Dla 123 suma wynosi 6, więc nie.',
    pitfall: 'Podzielność przez 3 nie wystarcza. Suma 6 dzieli się przez 3, ale nie przez 9.',
  },
  div10: {
    title: 'Podzielność przez 10',
    rule: 'Liczba jest podzielna przez 10, gdy kończy się cyfrą 0.',
    steps: ['Sprawdź cyfrę jedności, czyli ostatnią cyfrę.', 'Jeśli jest nią 0, odpowiedz: tak.'],
    example: '730 : 10 = 73 bez reszty. Liczba 703 nie jest podzielna przez 10, choć zawiera zero.',
    pitfall: 'Zero musi być na końcu liczby.',
  },
  div100: {
    title: 'Podzielność przez 100',
    rule: 'Liczba jest podzielna przez 100, gdy jej dwie ostatnie cyfry to 00.',
    steps: ['Sprawdź dwie ostatnie cyfry.', 'Dwa zera na końcu oznaczają: tak.'],
    example: '2300 : 100 = 23 bez reszty. Liczba 230 nie jest podzielna przez 100 — ma tylko jedno zero na końcu.',
    pitfall: 'Podzielność przez 10 nie oznacza podzielności przez 100.',
  },
  primes: {
    title: 'Liczby pierwsze i złożone',
    rule: 'Liczba pierwsza ma dokładnie dwa dzielniki: 1 i siebie. Liczba złożona ma ich więcej.',
    steps: ['Sprawdź, czy liczba jest większa od 1.', 'Poszukaj dzielnika innego niż 1 i ona sama.', 'Jeśli taki dzielnik istnieje, liczba jest złożona.'],
    example: '13 ma dzielniki 1 i 13 — jest pierwsza. 15 = 3 × 5, więc ma też dzielniki 3 i 5 — jest złożona.',
    pitfall: '0 i 1 nie są ani pierwsze, ani złożone. Liczba 2 jest pierwsza; to jedyna parzysta liczba pierwsza.',
  },
  factors: {
    title: 'Rozkład na czynniki pierwsze',
    rule: 'Zapisz liczbę jako iloczyn liczb pierwszych. Ich iloczyn musi dawać liczbę z zadania.',
    steps: ['Dziel przez najmniejszą pasującą liczbę pierwszą: 2, 3, 5, 7…', 'Zapisuj każdy dzielnik, także gdy się powtarza. Dziel dalej aż do 1.', 'Pomnóż zapisane czynniki, żeby sprawdzić wynik.'],
    example: '18 : 2 = 9, 9 : 3 = 3, 3 : 3 = 1. Zatem 18 = 2 × 3 × 3. Sprawdzenie: 2 × 3 × 3 = 18.',
    pitfall: 'Nie pomijaj powtórzeń: 2 × 3 to tylko 6. Zapis 2 × 9 daje 18, ale 9 nie jest liczbą pierwszą.',
  },
  gcd: {
    title: 'NWD — największy wspólny dzielnik',
    rule: 'NWD to największa liczba, przez którą obie liczby dzielą się bez reszty.',
    steps: ['Wypisz dzielniki obu liczb.', 'Zaznacz dzielniki, które występują na obu listach.', 'Wybierz największy z nich.'],
    example: 'Dzielniki 12: 1, 2, 3, 4, 6, 12. Dzielniki 18: 1, 2, 3, 6, 9, 18. Wspólne: 1, 2, 3, 6. NWD(12, 18) = 6.',
    pitfall: 'NWD: D jak dzielnik. Szukasz największego wspólnego dzielnika, nie najmniejszej wspólnej wielokrotności.',
  },
  lcm: {
    title: 'NWW — najmniejsza wspólna wielokrotność',
    rule: 'NWW to najmniejsza liczba większa od zera, która jest wielokrotnością obu liczb.',
    steps: ['Wypisz wielokrotności obu liczb większe od zera.', 'Szukaj pierwszej liczby, która pojawia się na obu listach.', 'Wybierz najmniejszą wspólną liczbę większą od zera. Sprawdź przez dzielenie: wynik musi dzielić się bez reszty przez KAŻDĄ z obu liczb.'],
    example: 'Wielokrotności 6: 6, 12, 18, 24… Wielokrotności 9: 9, 18, 27… Pierwsza wspólna liczba większa od zera to 18. NWW(6, 9) = 18. Sprawdzenie: 18 : 6 = 3 i 18 : 9 = 2. Liczba 12 odpada: dzieli się przez 6, ale nie przez 9.',
    pitfall: 'Pomiń zero. Nie zawsze trzeba mnożyć obie liczby: 6 × 9 = 54 jest wspólną wielokrotnością, ale nie najmniejszą.',
  },
};
