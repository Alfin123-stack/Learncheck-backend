export const LEVELS = {
  1: {
    name: "LEVEL DASAR",
    goal: "mudah dipahami pemula, satu konsep utama per soal, bahasa sederhana dan langsung",
    approaches: [
      "definisi",
      "fungsi",
      "tujuan",
      "manfaat",
      "contoh sederhana",
      "identifikasi ciri dasar",
    ],
    typeHint:
      'Gunakan "multiple_answer" untuk memilih beberapa ciri, contoh, atau fungsi yang tepat. Gunakan "multiple_choice" hanya jika konsepnya benar-benar tunggal.',
    feedbackHint: "Feedback singkat, jelas, dan langsung ke inti.",
  },
  2: {
    name: "LEVEL MENENGAH",
    goal: "menuntut pemahaman konseptual, bukan sekadar hafalan",
    approaches: [
      "hubungan antar konsep",
      "sebab-akibat",
      "perbandingan konsep",
      "identifikasi kesalahan pemahaman",
      "interpretasi situasi sederhana",
    ],
    typeHint:
      '"multiple_answer" adalah default untuk membandingkan beberapa pernyataan atau mengidentifikasi lebih dari satu kesalahan. Gunakan "multiple_choice" hanya jika analisis berujung pada satu kesimpulan mutlak.',
    feedbackHint:
      "Feedback menjelaskan alasan benar dan salah. Jawaban salah tetap harus masuk akal.",
  },
  3: {
    name: "LEVEL LANJUT",
    goal: "menantang secara logika dan menguji pemikiran tingkat tinggi; pertanyaan ringkas (maksimal 1-2 kalimat inti)",
    approaches: [
      "evaluasi asumsi tersembunyi",
      "analisis konsekuensi logis",
      "identifikasi kesalahan penalaran",
      "penerapan konsep pada kondisi baru",
      "memilih beberapa solusi yang sama-sama terlihat benar",
    ],
    typeHint:
      'Sebisa mungkin gunakan "multiple_answer" untuk analisis multi-aspek. Gunakan "multiple_choice" hanya jika ada satu keputusan paling optimal.',
    feedbackHint:
      "Feedback boleh lebih panjang dari soal dan menjelaskan logika pemilihan jawaban.",
  },
};

export const MIN_MULTIPLE_ANSWER_RATIO = 0.6;
