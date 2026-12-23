// Questions used to prove who you are when you forget your password.
export const QUESTIONS = [
  { id: "school", en: "What was the name of your first school?", bn: "আপনার প্রথম স্কুলের নাম কী ছিল?" },
  { id: "nickname", en: "What was your childhood nickname?", bn: "ছোটবেলায় আপনার ডাকনাম কী ছিল?" },
  { id: "friend", en: "What is the name of your childhood best friend?", bn: "আপনার ছোটবেলার প্রিয় বন্ধুর নাম কী?" },
  { id: "teacher", en: "What is the name of your favourite teacher?", bn: "আপনার প্রিয় শিক্ষকের নাম কী?" },
  { id: "pet", en: "What was the name of your first pet?", bn: "আপনার প্রথম পোষা প্রাণীর নাম কী ছিল?" },
] as const;

export const QUESTION_IDS = QUESTIONS.map((q) => q.id) as [string, ...string[]];

/** Capital letters and extra spaces should not lock anyone out. */
export const normalizeAnswer = (s: string) => s.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
