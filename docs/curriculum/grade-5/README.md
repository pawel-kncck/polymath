# Grade 5 curriculum / klasa 5

Planning baseline for **2026/2027**, verified **11 November 2026**.

## Which curriculum applies?

The 2026 reform starts with classes I and IV and advances with those cohorts. A pupil in class V in 2026/27 continues the earlier framework amended in 2024. Do not apply the new class-IV curriculum to this cohort or reuse this directory for class V in 2027/28 without review.

- [MEN implementation timetable, 12 March 2026](https://www.gov.pl/web/edukacja/nowe-podstawy-programowe-wychowania-przedszkolnego-i-ksztalcenia-ogolnego-dla-szkoly-podstawowej-wraz-ze-zmianami-w-ramowych-planach-nauczania-dla-publicznych-szkol-podstawowych--rozporzadzenia-podpisane.)
- [Official 2024 regulation, Dz.U. poz. 996, Annex 1](https://eli.gov.pl/api/acts/DU/2024/996/text.html)
- Readable ZPE references: [mathematics](https://zpe.gov.pl/podstawa-programowa/szkola-podstawowa/matematyka), [geography](https://zpe.gov.pl/podstawa-programowa/szkola-podstawowa/geografia), [biology](https://zpe.gov.pl/podstawa-programowa/szkola-podstawowa/biologia). Their page labels may show 2025/26; cohort applicability comes from the timetable above.

## Repository contents

- [Mathematics](mathematics.md): ten proposed chapters.
- [Geography](geography.md): five proposed chapters.
- [Biology](biology.md): seven proposed chapters.
- [Machine-readable chapter plan](chapters.json): stable IDs, requirement references, learning outcomes, assessment formats and design notes. Planning data, not runtime question content.
- [Source manifest](sources/manifest.json): URLs, retrieval date, extraction boundaries and SHA-256 checksums.
- `sources/*-2024.txt`: complete official subject sections, including later grades, retained for audit and future planning. These are legal-text extracts, not commercial textbook material. Text extraction cannot preserve embedded diagrams or formula layout; where an extract says “patrz oryginał”, consult the linked official document.

## How to design a chapter

1. Select a chapter ID and verify each requirement against the source. The mathematics law groups requirements into IV–VI; biology requirements span the stage. Our year allocation must not be presented as an official annual prescription.
2. Break each outcome into observable skills and prerequisites. Link future tasks to the chapter ID and an exact requirement reference; retain an immutable content version.
3. Include an explanation, a worked example, guided practice, new transfer questions and a delayed revisit. Do not reuse worked-example numbers as evidence of transfer.
4. Assess explanations, diagrams, experiments and practical work where required. Binary recognition alone cannot cover the curriculum.
5. Define scoring, acceptable variants and misconception feedback before implementation. Separate malformed input, skips, assisted work, repetitions and first exposure.
6. Check Polish wording, mathematical/scientific accuracy, accessibility and image/source rights. Mark chapter status implemented only after a coverage audit and tests.

All chapter statuses are currently `planned`; existing prototypes provide partial content only. Chapters are grouped for product design, not a claim about a particular school textbook or lesson timetable.
