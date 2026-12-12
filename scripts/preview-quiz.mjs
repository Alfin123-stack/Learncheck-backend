// Pratinjau kualitas: membuat 6 soal contoh (level 1 dan 2) dari satu materi.
// Menjalankan: npm run content:preview-quiz -- html-dasar   (butuh kunci API di .env)
import { generateQuiz } from "../src/services/quizGenerationService.js";

const slug = process.argv[2];
if (!slug) {
  console.error("Pemakaian: npm run content:preview-quiz -- <slug-materi>");
  process.exit(1);
}

for (const level of [1, 2]) {
  const { quiz, meta } = await generateQuiz({ tutorialId: slug, level });
  console.log(`\n===== Level ${level} (${meta.provider}/${meta.model}) =====`);
  quiz.forEach((q, i) => {
    console.log(`\n${i + 1}. [${q.concept}] (${q.type}) ${q.question}`);
    if (q.code) console.log(`   --- kode (${q.code.language}) ---\n${q.code.text}\n   ---`);
    for (const [k, o] of Object.entries(q.options)) {
      console.log(`   ${o.isCorrect ? "✔" : " "} ${k}. ${o.text}`);
    }
    console.log(`   Penjelasan: ${q.explanation}`);
  });
}
process.exit(0);
