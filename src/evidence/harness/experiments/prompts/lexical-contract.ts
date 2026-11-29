// ============================================================
// EXPERIMENTAL — LEXICAL CONTRACT PARAGRAPH
// ============================================================
// Digunakan oleh treatment A dan A'.
// TIDAK ADA di production prompt.
//
// Kontrak (sesuai senior amendment #1):
//   "literal di dalam CANDIDATE SPAN yang relevan"
//   bukan "literal di dalam chunk".
// ============================================================

export const LEXICAL_CONTRACT = `
==================================================
SUBTOPIC — KONTRAK LEXICAL
==================================================

subtopic HARUS berupa kata/frasa yang muncul LITERAL
di dalam CANDIDATE SPAN yang relevan.

Candidate span adalah unit teks minimum dari source
yang mendukung claim (bukan seluruh chunk).

- JANGAN gunakan sinonim atau istilah user-friendly.
  (contoh SALAH: "kamera depan" jika candidate span
  menulis "kamera selfie").
- JANGAN gunakan term generik jika ada term spesifik
  literal yang tersedia di candidate span.
  (contoh SALAH: "kamera" jika candidate span menulis
  "kamera ultrawide").
- Jika tidak ada term literal di candidate span yang
  mewakili subjek, gunakan null.
- Panjang: 1-3 kata. Bahasa: sesuai source.
`;
