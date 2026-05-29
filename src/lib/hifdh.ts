

function initTestVerses() {
  const verses: Record<number, { verse: number; partial: string; blanks: string[]; options: string[][] }[]> = {};

  const testData: { surah: number; verse: number; text: string; blanks: string[]; alt: string[][] }[] = [];

  testData.push({
    surah: 1, verse: 1, text: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ", blanks: ["الرَّحْمَٰنِ"],
    alt: [["الرَّحِيمِ", "الرَّحْمَٰنِ", "الْعَظِيمِ", "الْكَرِيمِ"]]
  });
  testData.push({
    surah: 1, verse: 2, text: "الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ", blanks: ["الْحَمْدُ"],
    alt: [["الْحَمْدُ", "السَّلَامُ", "الْمَجْدُ", "الشُّكْرُ"]]
  });
  testData.push({
    surah: 1, verse: 3, text: "الرَّحْمَٰنِ الرَّحِيمِ", blanks: ["الرَّحْمَٰنِ"],
    alt: [["الرَّحِيمِ", "الرَّحْمَٰنِ", "الْعَظِيمِ", "الْكَرِيمِ"]]
  });
  testData.push({
    surah: 1, verse: 5, text: "إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ", blanks: ["نَعْبُدُ"],
    alt: [["نَسْتَعِينُ", "نَعْبُدُ", "نَشْكُرُ", "نَحْمَدُ"]]
  });

  testData.push({
    surah: 36, verse: 1, text: "يس", blanks: ["يس"],
    alt: [["يس", "طه", "حم", "ق"]]
  });
  testData.push({
    surah: 36, verse: 2, text: "وَالْقُرْآنِ الْحَكِيمِ", blanks: ["الْحَكِيمِ"],
    alt: [["الْحَكِيمِ", "الْكَرِيمِ", "الْعَظِيمِ", "الْمَجِيدِ"]]
  });
  testData.push({
    surah: 55, verse: 1, text: "الرَّحْمَٰنُ", blanks: ["الرَّحْمَٰنُ"],
    alt: [["الرَّحْمَٰنُ", "الرَّحِيمُ", "اللَّهُ", "رَبُّ"]]
  });
  testData.push({
    surah: 67, verse: 1, text: "تَبَارَكَ الَّذِي بِيَدِهِ الْمُلْكُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ", blanks: ["الْمُلْكُ"],
    alt: [["الْمُلْكُ", "الْمَلَكُوتُ", "الْأَمْرُ", "الْخَيْرُ"]]
  });
  testData.push({
    surah: 78, verse: 1, text: "عَمَّ يَتَسَاءَلُونَ", blanks: ["يَتَسَاءَلُونَ"],
    alt: [["يَتَسَاءَلُونَ", "يَتَذَاكَرُونَ", "يَتَحَادَثُونَ", "يَخْتَصِمُونَ"]]
  });
  testData.push({
    surah: 112, verse: 1, text: "قُلْ هُوَ اللَّهُ أَحَدٌ", blanks: ["أَحَدٌ"],
    alt: [["أَحَدٌ", "الصَّمَدُ", "الْوَاحِدُ", "الْقَاهِرُ"]]
  });
  testData.push({
    surah: 112, verse: 2, text: "اللَّهُ الصَّمَدُ", blanks: ["الصَّمَدُ"],
    alt: [["الصَّمَدُ", "أَحَدٌ", "الْوَاحِدُ", "الْأَحَدُ"]]
  });
  testData.push({
    surah: 113, verse: 1, text: "قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ", blanks: ["الْفَلَقِ"],
    alt: [["الْفَلَقِ", "النَّاسِ", "الْخَلْقِ", "الصُّبْحِ"]]
  });
  testData.push({
    surah: 114, verse: 1, text: "قُلْ أَعُوذُ بِرَبِّ النَّاسِ", blanks: ["النَّاسِ"],
    alt: [["النَّاسِ", "الْفَلَقِ", "الْعَالَمِينَ", "السَّمَاوَاتِ"]]
  });

  for (const td of testData) {
    if (!verses[td.surah]) verses[td.surah] = [];
    verses[td.surah].push({
      verse: td.verse,
      partial: td.text,
      blanks: td.blanks,
      options: td.alt,
    });
  }

  return verses;
}

let _testVerses: Record<number, { verse: number; partial: string; blanks: string[]; options: string[][] }[]> | null = null;

export function getHifdhTestVerses(surahId?: number) {
  if (!_testVerses) _testVerses = initTestVerses();
  if (surahId && _testVerses[surahId]) return _testVerses[surahId];
  return _testVerses;
}

export function getRandomTest(limit: number = 5) {
  if (!_testVerses) _testVerses = initTestVerses();
  const all: { surah: number; verse: number; partial: string; blanks: string[]; options: string[][] }[] = [];

  for (const [surahId, verses] of Object.entries(_testVerses)) {
    for (const v of verses) {
      all.push({ surah: parseInt(surahId), ...v });
    }
  }

  const shuffled = all.sort(() => Math.random() - 0.5);
  return shuffled.slice(0, Math.min(limit, shuffled.length));
}
