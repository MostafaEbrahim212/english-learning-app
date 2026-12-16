// Placement Test (A1 -> C1) with Listening, Reading, Vocabulary & Grammar
export const PLACEMENT_QUESTIONS = [
  {
    id: 'pt1',
    level: 'A1',
    skill: 'listening',
    type: 'listening_mcq',
    audio: 'pt_1',
    audioText: 'Good morning! My name is Omar and I live in Cairo.',
    questionAr: 'اسمع الجملة واختار المعلومة الصح:',
    options: [
      { id: 'a', text: 'عمر يعيش في القاهرة' },
      { id: 'b', text: 'عمر يعيش في الإسكندرية' },
      { id: 'c', text: 'عمر يذهب إلى المدرسة' },
    ],
    correct: 'a',
    explainAr: 'المتحدث قال: "My name is Omar and I live in Cairo" يعني اسمه عمر ويعيش في القاهرة.',
  },
  {
    id: 'pt2',
    level: 'A1',
    skill: 'grammar',
    type: 'mcq',
    questionAr: 'اختار الكلمة الصح لتكملة الجملة:',
    promptEn: 'She ___ coffee every morning.',
    options: [
      { id: 'a', text: 'drink' },
      { id: 'b', text: 'drinks' },
      { id: 'c', text: 'drinking' },
    ],
    correct: 'b',
    explainAr: 'مع الضمائر (he / she / it) في المضارع البسيط نضيف -s للفعل: She drinks.',
  },
  {
    id: 'pt3',
    level: 'A1',
    skill: 'reading',
    type: 'reading_mcq',
    passageEn: 'Sara wakes up at seven. She eats breakfast and takes the metro to her office at eight.',
    questionAr: 'اقرأ الفقرة واختار الإجابة الصح: إزاي سارة بتروح شغلها؟',
    options: [
      { id: 'a', text: 'بالمترو (by metro)' },
      { id: 'b', text: 'مشي على رجليها (walking)' },
      { id: 'c', text: 'بالعربية (by car)' },
    ],
    correct: 'a',
    explainAr: 'في النص: "takes the metro to her office" يعني تأخذ المترو إلى مكتبها.',
  },
  {
    id: 'pt4',
    level: 'A2',
    skill: 'listening',
    type: 'listening_mcq',
    audio: 'pt_2',
    audioText: 'Yesterday, I went to the supermarket to buy some bread and fresh tomatoes.',
    questionAr: 'اسمع الجملة واختار: المتحدث راح السوبر ماركت إمتى؟',
    options: [
      { id: 'a', text: 'النهاردة الصبح' },
      { id: 'b', text: 'إمبارح (Yesterday)' },
      { id: 'c', text: 'بكرة' },
    ],
    correct: 'b',
    explainAr: 'بدأ الجملة بكلمة "Yesterday" يعني إمبارح، واستخدم الفعل الماضي "went".',
  },
  {
    id: 'pt5',
    level: 'A2',
    skill: 'grammar',
    type: 'mcq',
    questionAr: 'اختار الإجابة الصحيحة:',
    promptEn: 'We do not have ___ sugar left in the kitchen.',
    options: [
      { id: 'a', text: 'some' },
      { id: 'b', text: 'many' },
      { id: 'c', text: 'any' },
    ],
    correct: 'c',
    explainAr: 'في الجملة المنفية (do not have) ومع الكلمات غير المعدودة مثل sugar نستخدم any.',
  },
  {
    id: 'pt6',
    level: 'B1',
    skill: 'reading',
    type: 'reading_mcq',
    passageEn:
      'Although Kareem was tired after a long day at work, he still practiced English listening for fifteen minutes before sleeping.',
    questionAr: 'اقرأ الجملة: إيه اللي عمله كريم رغم إنه كان تعبان؟',
    options: [
      { id: 'a', text: 'نام فوراً بدون مذاكرة' },
      { id: 'b', text: 'اتمرن على الاستماع 15 دقيقة قبل النوم' },
      { id: 'c', text: 'رجع الشغل تاني' },
    ],
    correct: 'b',
    explainAr: 'كلمة "Although" تعني "رغم أن"، ورغم تعبه تدرب على الاستماع 15 دقيقة.',
  },
  {
    id: 'pt7',
    level: 'B1',
    skill: 'listening',
    type: 'listening_mcq',
    audio: 'pt_3',
    audioText: 'If you listen to short stories every day, your comprehension will improve much faster.',
    questionAr: 'اسمع النصيحة واختار معناها الصح:',
    options: [
      { id: 'a', text: 'الاستماع للقصص يومياً بيحسن الفهم أسرع' },
      { id: 'b', text: 'لازم تحفظ قواعد فقط بدون استماع' },
      { id: 'c', text: 'القصص القصيرة صعبة للمبتدئين' },
    ],
    correct: 'a',
    explainAr: '"your comprehension will improve much faster" معناها فهمك سيتحسن بشكل أسرع.',
  },
  {
    id: 'pt8',
    level: 'B2',
    skill: 'vocabulary',
    type: 'mcq',
    questionAr: 'اختار المعنى الأنسب مكان النقط:',
    promptEn: 'The speaker explained the complex idea so clearly that everyone could ___ it.',
    options: [
      { id: 'a', text: 'grasp' },
      { id: 'b', text: 'ignore' },
      { id: 'c', text: 'postpone' },
    ],
    correct: 'a',
    explainAr: 'الفعل "grasp" هنا معناه "يفهم / يستوعب" فكرة معقدة.',
  },
  {
    id: 'pt9',
    level: 'C1',
    skill: 'grammar',
    type: 'mcq',
    questionAr: 'اختار التركيب الصحيح (مستوى متقدم):',
    promptEn: 'Not only ___ the report on time, but she also presented clear solutions.',
    options: [
      { id: 'a', text: 'she finished' },
      { id: 'b', text: 'did she finish' },
      { id: 'c', text: 'she did finish' },
    ],
    correct: 'b',
    explainAr: 'عندما تبدأ الجملة بـ "Not only" يحدث قلب (Inversion) فنضع الفعل المساعد قبل الفاعل: did she finish.',
  },
];

export function evaluatePlacement(answers) {
  let score = 0;
  let readingRight = 0;
  let readingTotal = 0;
  let listeningRight = 0;
  let listeningTotal = 0;

  for (const q of PLACEMENT_QUESTIONS) {
    const isCorrect = answers[q.id] === q.correct;
    if (isCorrect) score += 1;
    if (q.skill === 'reading') {
      readingTotal += 1;
      if (isCorrect) readingRight += 1;
    }
    if (q.skill === 'listening') {
      listeningTotal += 1;
      if (isCorrect) listeningRight += 1;
    }
  }

  let level = 'A1';
  let summaryAr = 'مستواك الحالي مبتدئ (A1) — ودي أفضل نقطة بداية تبني فيها أساس قوي في القراءة والاستماع.';
  if (score >= 8) {
    level = 'C1';
    summaryAr = 'ممتاز! مستواك متقدم (C1)، تقدر تبدأ بالوحدات المتقدمة أو تراجع السريع من A1.';
  } else if (score >= 6) {
    level = 'B1';
    summaryAr = 'مستواك متوسط (B1) — عندك أساس كويس، والتركيز على الاستماع والقراءة هينقلك بسرعة.';
  } else if (score >= 4) {
    level = 'A2';
    summaryAr = 'مستواك فوق المبتدئ (A2) — بننصحك تبدأ بوحدة A1 للمراجعة السريعة أو تدخل على A2.';
  }

  return {
    score,
    total: PLACEMENT_QUESTIONS.length,
    level,
    summaryAr,
    readingScore: `${readingRight}/${readingTotal}`,
    listeningScore: `${listeningRight}/${listeningTotal}`,
  };
}
