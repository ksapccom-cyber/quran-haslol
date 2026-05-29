const RULE_COLORS: Record<string, string> = {
  noon_sakin: "#e74c3c",
  meem_sakin: "#2980b9",
  mad: "#8e44ad",
  qalqala: "#d4a017",
  lam_jalala: "#1a5276",
  ghunna: "#27ae60",
  idgham: "#c0392b",
  ikhfa: "#e67e22",
  iqlab: "#16a085",
  tafkhim: "#a93226",
  tarqiq: "#2c3e50",
};

const TAJWEED_RULES = [
  { name: "إظهار حلقي", rule: "noon_sakin", arabic: "إظهار حلقي" },
  { name: "إدغام", rule: "idgham", arabic: "إدغام" },
  { name: "إقلاب", rule: "iqlab", arabic: "إقلاب" },
  { name: "إخفاء", rule: "ikhfa", arabic: "إخفاء" },
  { name: "غنة", rule: "ghunna", arabic: "غنة" },
  { name: "مد", rule: "mad", arabic: "مد" },
  { name: "قلقلة", rule: "qalqala", arabic: "قلقلة" },
  { name: "تفخيم", rule: "tafkhim", arabic: "تفخيم" },
  { name: "ترقيق", rule: "tarqiq", arabic: "ترقيق" },
];

export function getTajweedRules() {
  return TAJWEED_RULES;
}

export function getRuleColor(rule: string): string {
  return RULE_COLORS[rule] || "#666";
}

export function getTajweedExplanation(rule: string): string {
  const explanations: Record<string, string> = {
    noon_sakin: "إظهار: إخراج النون الساكنة من مخرجها بغير غنة إذا جاء بعدها أحد حروف الحلق (ء هـ ع ح غ خ)",
    idgham: "إدغام: إدخال النون الساكنة أو التنوين في الحرف الذي بعده بحيث يصيران حرفاً واحداً مشدداً",
    iqlab: "إقلاب: قلب النون الساكنة أو التنوين ميماً مع الغنة والإخفاء عند الباء",
    ikhfa: "إخفاء: النطق بالنون الساكنة أو التنوين بحالة بين الإظهار والإدغام مع الغنة عند بقية الحروف",
    ghunna: "غنة: صوت يخرج من الخيشوم توجد في النون والميم المشددتين",
    mad: "مد: إطالة الصوت بحرف من حروف المد (ا و ي)",
    qalqala: "قلقلة: اضطراب الصوت في المخرج عند النطق بالحرف ساكناً حتى يسمع له نبرة قوية",
    tafkhim: "تفخيم: تضخيم صوت الحرف وإشباعه بامتلاء الفم بالصدى",
    tarqiq: "ترقيق: تنحيف صوت الحرف وعدم امتلاء الفم بالصدى",
  };
  return explanations[rule] || "";
}

export function applyTajweedColors(text: string): string {
  const chars = [...text];
  const result: string[] = [];
  let i = 0;

  while (i < chars.length) {
    const c = chars[i];
    const next = i + 1 < chars.length ? chars[i + 1] : "";
    const prev = i > 0 ? chars[i - 1] : "";

    if ((c === "ن" || c === "م") && next === "\u0651") {
      result.push(`<span class="tajweed-ghunna">${c}${next}</span>`);
      i += 2;
    } else if (c === "\u064B" || c === "\u064C" || c === "\u064D") {
      result.push(`<span class="tajweed-noon-sakin">${c}</span>`);
      i += 1;
    } else if (c === "\u0652") {
      result.push(`<span class="tajweed-sukoon">${c}</span>`);
      i += 1;
    } else if ((c === "م" || c === "ن") && next === "\u0652") {
      result.push(`<span class="tajweed-meem-sakin">${c}${next}</span>`);
      i += 2;
    } else if (
      (c === "ا" || c === "و" || c === "ي") &&
      (next === "\u0651" || next === "\u0652")
    ) {
      result.push(`<span class="tajweed-mad">${c}${next}</span>`);
      i += 2;
    } else if ("قطبجد".includes(c) && next === "\u0652") {
      result.push(`<span class="tajweed-qalqala">${c}${next}</span>`);
      i += 2;
    } else {
      if (c === "ا" && next === "\u0653") {
        result.push(`<span class="tajweed-mad">${c}${next}</span>`);
        i += 2;
      } else {
        result.push(c);
        i += 1;
      }
    }
  }
  return result.join("");
}

export function getTajweedQuizQuestions() {
  return [
    {
      id: 1,
      question: "ما هو حكم النون الساكنة إذا جاء بعدها حرف (ب)؟",
      options: ["إظهار", "إدغام", "إقلاب", "إخفاء"],
      correct: "إقلاب",
      explanation: "عند مجيء الباء بعد النون الساكنة تقلب النون ميماً مع الغنة",
    },
    {
      id: 2,
      question: "ما هي حروف الإظهار الحلقي؟",
      options: ["ء هـ ع ح غ خ", "ب ج د ط ق", "ي ر م ل و ن", "ص ض ط ظ"],
      correct: "ء هـ ع ح غ خ",
      explanation: "حروف الإظهار الحلقي هي: الهمزة والهاء والعين والحاء والغين والخاء",
    },
    {
      id: 3,
      question: "كم حركة يمد المد الطبيعي؟",
      options: ["حركتان", "أربع حركات", "ست حركات", "ثمان حركات"],
      correct: "حركتان",
      explanation: "المد الطبيعي يمد بمقدار حركتين فقط",
    },
    {
      id: 4,
      question: "ما هي حروف القلقلة؟",
      options: ["قطبجد", "أحكي", "صفير", "لن عمر"],
      correct: "قطبجد",
      explanation: "حروف القلقلة مجموعة في (قطبجد): القاف والطاء والباء والجيم والدال",
    },
    {
      id: 5,
      question: "متى تكون الميم الساكنة مخفاة؟",
      options: ["عند الباء", "عند الميم", "عند بقية الحروف", "عند الواو والفاء"],
      correct: "عند الباء",
      explanation: "تخفى الميم الساكنة عند الباء فقط مع الغنة",
    },
    {
      id: 6,
      question: "ما تعريف الغنة؟",
      options: ["صوت يخرج من الخيشوم", "صوت يخرج من الحلق", "صوت يخرج من الشفتين", "صوت يخرج من اللسان"],
      correct: "صوت يخرج من الخيشوم",
      explanation: "الغنة صوت يخرج من الخيشوم (الأنف) وتوجد في النون والميم",
    },
    {
      id: 7,
      question: "ما مقدار مد البدل؟",
      options: ["حركتان", "أربع حركات", "ست حركات", "يجوز حركتان أو أربع"],
      correct: "حركتان",
      explanation: "مد البدل يمد بمقدار حركتين فقط قياساً",
    },
    {
      id: 8,
      question: "حروف الإدغام بغير غنة هي؟",
      options: ["ل ر", "ي ن م و", "ب ج د ط ق", "ء هـ ع ح غ خ"],
      correct: "ل ر",
      explanation: "حروف الإدغام بغير غنة هما اللام والراء",
    },
    {
      id: 9,
      question: "ما هو المد اللازم؟",
      options: ["ما اتصل فيه سبب المد بالسكون الأصلي", "ما كان سببه الهمز", "ما كان سببه السكون العارض", "ما كان مقداره حركتان"],
      correct: "ما اتصل فيه سبب المد بالسكون الأصلي",
      explanation: "المد اللازم هو ما اتصل فيه حرف المد بسكون أصلي لازم",
    },
    {
      id: 10,
      question: "كم حركة يمد المد الجائز المنفصل؟",
      options: ["حركتان", "أربع حركات", "خمس حركات", "يجوز حركتان أو أربع أو ست"],
      correct: "يجوز حركتان أو أربع أو ست",
      explanation: "يجوز في المد المنفصل القصر (حركتان) أو التوسط (أربع) أو المد (ست)",
    },
    {
      id: 11,
      question: "ما هي حروف التفخيم الدائمة؟",
      options: ["خص ضغط قظ", "ب ج د ط ق", "ء هـ ع ح", "ف ق ك ل"],
      correct: "خص ضغط قظ",
      explanation: "حروف التفخيم الدائمة مجموعة في (خص ضغط قظ)",
    },
    {
      id: 12,
      question: "متى ترقق الراء؟",
      options: ["إذا كانت مكسورة", "إذا كانت مفتوحة", "إذا كانت مضمومة", "إذا كانت ساكنة بعد فتح"],
      correct: "إذا كانت مكسورة",
      explanation: "ترقق الراء إذا كانت مكسورة أو ساكنة بعد كسر أصلي",
    },
  ];
}
