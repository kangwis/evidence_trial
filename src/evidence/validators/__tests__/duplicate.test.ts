// ============================================================
// PHASE B UNIT TESTS — DUPLICATE VALIDATOR
// ============================================================
// Mencakup D-01 sampai D-07 sesuai kontrak Phase B.
// ============================================================

import { describe, test, expect } from 'vitest';
import { DuplicateValidator } from '../duplicate';
import type { EvidenceItem } from '../../types';

// ------------------------------------------------------------
// FIXTURE E139/E140 — Data aktual dari evidence_data v4.1
//
// CATATAN (audit histori E140, lihat rangkuman audit bagian 11.4 #3):
// E140 punya type:'FACT' + reviewer_assessment:'negative', yang
// SEBENARNYA melanggar AssessmentValidator (assessment.ts). Ini BUKAN
// bug aktif -- DuplicateValidator tidak pernah memeriksa validitas
// assessment, dan fixture ini hanya dipakai untuk menguji
// duplicate-detection secara terisolasi (tidak pernah dialirkan lewat
// EvidenceValidator.validate() di test ini). Dipertahankan apa adanya
// sebagai data historis, JANGAN dijadikan contoh evidence yang valid
// secara schema.
// ------------------------------------------------------------

const E139_FIXTURE: EvidenceItem = {
  evidence_id: 'E139',
  topic: 'camera',
  subtopic: 'selfie',
  type: 'OPINION',
  claim: 'Reviewer menyampaikan kekurangan tidak adanya opsi perekaman 60 fps di kamera selfie.',
  value: null,
  unit: null,
  context: 'kamera selfie',
  comparison_target: null,
  reviewer_assessment: 'negative',
  certainty: 'explicit',
  source_excerpt: 'tidak ada opsi perekaman 60 fps di kamera selfie-nya',
  source_coordinates: {
    chunk_index: 8,
    segment_start_index: 358,
    segment_end_index: 358
  }
};

const E140_FIXTURE: EvidenceItem = {
  evidence_id: 'E140',
  topic: 'camera',
  subtopic: 'selfie',
  type: 'FACT',
  claim: 'Tidak ada opsi perekaman 60 fps di kamera selfie.',
  value: null,
  unit: null,
  context: 'perekaman video kamera selfie',
  comparison_target: null,
  reviewer_assessment: 'negative',
  certainty: 'explicit',
  source_excerpt: 'tidak ada opsi perekaman 60 fps di kamera selfie-nya.',
  source_coordinates: {
    chunk_index: 8,
    segment_start_index: 358,
    segment_end_index: 358
  }
};

// ------------------------------------------------------------
// FIXTURE LAIN
// ------------------------------------------------------------

const E062_FIXTURE: EvidenceItem = {
  evidence_id: 'E062',
  topic: 'software',
  subtopic: 'update_policy',
  type: 'FACT',
  claim: 'Jaminan pembaruan hingga 6 generasi Android dan 6 tahun security patch',
  value: '6',
  unit: 'tahun',
  context: 'jaminan pembaruan software',
  comparison_target: null,
  reviewer_assessment: null,
  certainty: 'explicit',
  source_excerpt: '6 generasi Android dan 6 tahun security patch',
  source_coordinates: {
    chunk_index: 2,
    segment_start_index: 160,
    segment_end_index: 160
  }
};

const E179_FIXTURE: EvidenceItem = {
  evidence_id: 'E179',
  topic: 'software',
  subtopic: 'update_policy',
  type: 'FACT',
  claim: 'Jaminan pembaruan hingga 6 generasi Android dan 6 tahun security patch',
  value: '6',
  unit: 'tahun',
  context: 'kebijakan update software',
  comparison_target: null,
  reviewer_assessment: 'positive',
  certainty: 'explicit',
  source_excerpt: '6 generasi Android dan 6 tahun Security Patch',
  source_coordinates: {
    chunk_index: 13,
    segment_start_index: 432,
    segment_end_index: 432
  }
};

// ------------------------------------------------------------
// DESCRIBE
// ------------------------------------------------------------

describe('DUPLICATE VALIDATOR', () => {
  // ==========================================================
  // D-01: E139/E140 — actual fixture
  // ==========================================================

  test('D-01: E139/E140 — same occurrence + same excerpt + related claim → KEEP_FIRST', () => {
    const result = DuplicateValidator.detect([
      E139_FIXTURE,
      E140_FIXTURE
    ]);

    expect(result.candidates).toHaveLength(1);
    expect(result.duplicatePairs).toHaveLength(1);

    expect(result.duplicatePairs[0]).toMatchObject({
      evidence_id_a: 'E139',
      evidence_id_b: 'E140',
      action: 'KEEP_FIRST'
    });
  });  // D-01 diperbarui setelah type guard revision (2026-12-18).
  // Sebelumnya: KEEP_FIRST (OPINION E139 dipertahankan, FACT E140 di-drop).
  // Sesudah: PRESERVE, karena type guard identik mem-preserve saat
  // kept=OPINION (OPINION membawa sentimen "kekurangan" yang tidak ada
  // di claim FACT E140). Audit korpus: 21 FACT→OPINION identik + 4
  // MEASUREMENT→OPINION identik akan dipelajari terpisah untuk
  // memastikan apakah OPINION selalu aman hilang.
  test('D-01: E139/E140 — same occurrence + same excerpt + OPINION vs FACT → PRESERVE (type guard)', () => {
    const result = DuplicateValidator.detect([
      E139_FIXTURE,
      E140_FIXTURE
    ]);

    expect(result.candidates).toHaveLength(1);
    expect(result.duplicatePairs).toHaveLength(1);

    expect(result.duplicatePairs[0]).toMatchObject({
      evidence_id_a: 'E139',
      evidence_id_b: 'E140',
      action: 'PRESERVE'
    });
    expect(result.duplicatePairs[0].keptId).toBeUndefined();
  });

  // ==========================================================
  // D-02: Same claim, different context → PRESERVE
  // ==========================================================

  test('D-02: Same claim, different context → PRESERVE', () => {
    const evidenceList: EvidenceItem[] = [
      {
        evidence_id: 'E001',
        topic: 'gaming',
        subtopic: 'temperature',
        type: 'MEASUREMENT',
        claim: 'Suhu mencapai 45°C',
        context: 'Mobile Legends, match ketiga',
        source_excerpt: 'suhu permukaannya mencapai 45°C',
        source_coordinates: {
          chunk_index: 5,
          segment_start_index: 100,
          segment_end_index: 100
        }
      },
      {
        evidence_id: 'E002',
        topic: 'gaming',
        subtopic: 'temperature',
        type: 'MEASUREMENT',
        claim: 'Suhu mencapai 45°C',
        context: 'Wuthering Waves, back cover',
        source_excerpt: 'suhu mencapai 45°C',
        source_coordinates: {
          chunk_index: 7,
          segment_start_index: 252,
          segment_end_index: 252
        }
      }
    ];

    const result = DuplicateValidator.detect(evidenceList);

    expect(result.candidates.length).toBeGreaterThan(0);
    expect(result.duplicatePairs[0].action).toBe('PRESERVE');
  });

  // ==========================================================
  // D-03: Same claim, different source occurrence → PRESERVE
  // ==========================================================

  test('D-03: Same claim, different source occurrence → PRESERVE', () => {
    const evidenceList: EvidenceItem[] = [
      E062_FIXTURE,
      E179_FIXTURE
    ];

    const result = DuplicateValidator.detect(evidenceList);

    expect(result.candidates.length).toBeGreaterThan(0);
    expect(result.duplicatePairs[0].action).toBe('PRESERVE');
  });

  // ==========================================================
  // D-04: Same occurrence + identical evidence → KEEP_FIRST
  // ==========================================================

  test('D-04: Same occurrence + identical evidence → KEEP_FIRST', () => {
    const evidenceList: EvidenceItem[] = [
      {
        evidence_id: 'E001',
        topic: 'display',
        subtopic: 'refresh_rate',
        type: 'FACT',
        claim: 'Refresh rate 120Hz',
        source_excerpt: 'Refresh rate-nya 120Hz',
        context: null,
        source_coordinates: {
          chunk_index: 1,
          segment_start_index: 76,
          segment_end_index: 76
        }
      },
      {
        evidence_id: 'E002',
        topic: 'display',
        subtopic: 'refresh_rate',
        type: 'FACT',
        claim: 'Refresh rate 120Hz',
        source_excerpt: 'Refresh rate-nya 120Hz',
        context: null,
        source_coordinates: {
          chunk_index: 1,
          segment_start_index: 76,
          segment_end_index: 76
        }
      }
    ];

    const result = DuplicateValidator.detect(evidenceList);

    expect(result.candidates).toHaveLength(1);
    expect(result.duplicatePairs[0]).toMatchObject({
      evidence_id_a: 'E001',
      evidence_id_b: 'E002',
      action: 'KEEP_FIRST'
    });
  });

  // ==========================================================
  // D-05: Unknown context, same coords, identical claim → KEEP_FIRST
  // ==========================================================

  test('D-05: Unknown context — same claim, same excerpt, same coords → KEEP_FIRST', () => {
  const evidenceList: EvidenceItem[] = [
    {
      evidence_id: 'E001',
      topic: 'gaming',
      subtopic: 'temperature',
      type: 'MEASUREMENT',
      claim: 'Suhu mencapai 45°C',
      context: null,
      source_excerpt: 'suhu mencapai 45°C',
      source_coordinates: {
        chunk_index: 1,
        segment_start_index: 100,
        segment_end_index: 100
      }
    },
    {
      evidence_id: 'E002',
      topic: 'gaming',
      subtopic: 'temperature',
      type: 'MEASUREMENT',
      claim: 'Suhu mencapai 45°C',
      context: 'Genshin Impact',
      source_excerpt: 'suhu mencapai 45°C',
      source_coordinates: {
        chunk_index: 1,
        segment_start_index: 100,
        segment_end_index: 100
      }
    }
  ];

  const result = DuplicateValidator.detect(evidenceList);

  expect(result.candidates.length).toBeGreaterThan(0);
  expect(result.duplicatePairs[0].action).toBe('KEEP_FIRST');
});

  // ==========================================================
  // D-06: Same segment, different chunk → SAME source → KEEP_FIRST
  // ==========================================================

  test('D-06: Same segment, different chunk → KEEP_FIRST', () => {
    const evidenceList: EvidenceItem[] = [
      {
        evidence_id: 'E001',
        topic: 'display',
        subtopic: 'refresh_rate',
        type: 'FACT',
        claim: 'Refresh rate 120Hz',
        source_excerpt: 'Refresh rate-nya 120Hz',
        context: null,
        source_coordinates: {
          chunk_index: 8,
          segment_start_index: 358,
          segment_end_index: 358
        }
      },
      {
        evidence_id: 'E002',
        topic: 'display',
        subtopic: 'refresh_rate',
        type: 'FACT',
        claim: 'Refresh rate 120Hz',
        source_excerpt: 'Refresh rate-nya 120Hz',
        context: null,
        source_coordinates: {
          chunk_index: 9,
          segment_start_index: 358,
          segment_end_index: 358
        }
      }
    ];

    const result = DuplicateValidator.detect(evidenceList);

    expect(result.candidates).toHaveLength(1);
    expect(result.duplicatePairs[0]).toMatchObject({
      evidence_id_a: 'E001',
      evidence_id_b: 'E002',
      action: 'KEEP_FIRST'
    });
      test('FACT vs MEASUREMENT (D-06 style, subtopic sama, excerpt identik) -> KEEP_FIRST', () => {
    const evidenceList: EvidenceItem[] = [
      {
        evidence_id: 'E001',
        topic: 'display',
        subtopic: 'refresh_rate',
        type: 'FACT',
        claim: 'Refresh rate 120Hz',
        source_excerpt: 'Refresh Rate-nya 120Hz',
        context: null,
        source_coordinates: { chunk_index: 8, segment_start_index: 358, segment_end_index: 358 }
      } as any,
      {
        evidence_id: 'E002',
        topic: 'display',
        subtopic: 'refresh_rate',
        type: 'MEASUREMENT',
        claim: 'Refresh rate 120Hz',
        source_excerpt: 'Refresh Rate-nya 120Hz',
        context: null,
        source_coordinates: { chunk_index: 9, segment_start_index: 358, segment_end_index: 358 }
      } as any
    ];

    const result = DuplicateValidator.detect(evidenceList);
    expect(result.duplicatePairs).toHaveLength(1);
    expect(result.duplicatePairs[0].action).toBe('KEEP_FIRST');
  });
  });

  // ==========================================================
  // D-07: Different segment occurrence → PRESERVE
  // ==========================================================

  test('D-07: Different segment occurrence → PRESERVE', () => {
    const evidenceList: EvidenceItem[] = [
      {
        evidence_id: 'E001',
        topic: 'display',
        subtopic: 'refresh_rate',
        type: 'FACT',
        claim: 'Refresh rate 120Hz',
        source_excerpt: 'Refresh rate-nya 120Hz',
        context: null,
        source_coordinates: {
          chunk_index: 8,
          segment_start_index: 358,
          segment_end_index: 358
        }
      },
      {
        evidence_id: 'E002',
        topic: 'display',
        subtopic: 'refresh_rate',
        type: 'FACT',
        claim: 'Refresh rate 120Hz',
        source_excerpt: 'Refresh rate-nya 120Hz',
        context: null,
        source_coordinates: {
          chunk_index: 9,
          segment_start_index: 400,
          segment_end_index: 400
        }
      }
    ];

    const result = DuplicateValidator.detect(evidenceList);

    expect(result.candidates).toHaveLength(1);
    expect(result.duplicatePairs[0]).toMatchObject({
      evidence_id_a: 'E001',
      evidence_id_b: 'E002',
      action: 'PRESERVE'
    });
  });

  test('D-08: Same source + different excerpt + unknown context → PRESERVE', () => {
  const evidenceList: EvidenceItem[] = [
    {
      evidence_id: 'E001',
      topic: 'camera',
      subtopic: 'main_camera',
      type: 'MEASUREMENT',
      claim: 'Video 1080p 30 fps stabil',
      context: null,
      source_excerpt: 'video 1080p 30 fps stabil',
      source_coordinates: {
        chunk_index: 8,
        segment_start_index: 300,
        segment_end_index: 300
      }
    },
    {
      evidence_id: 'E002',
      topic: 'camera',
      subtopic: 'main_camera',
      type: 'MEASUREMENT',
      claim: 'Video 1080p 60 fps goyang',
      context: null,
      source_excerpt: 'video 1080p 60 fps goyang',
      source_coordinates: {
        chunk_index: 8,
        segment_start_index: 300,
        segment_end_index: 300
      }
    }
  ];

  const result = DuplicateValidator.detect(evidenceList);

  expect(result.candidates).toHaveLength(0);
  expect(result.duplicatePairs).toHaveLength(0);
});

  // ==========================================================
  // NEGATIVE CONTROL: No duplicate → no candidates
  // ==========================================================

  test('NEGATIVE: Different topic → no candidates', () => {
    const evidenceList: EvidenceItem[] = [
      {
        evidence_id: 'E001',
        topic: 'display',
        subtopic: 'brightness',
        type: 'MEASUREMENT',
        claim: 'Brightness 358 nits',
        source_excerpt: 'brightness 358 nits',
        source_coordinates: {
          chunk_index: 1,
          segment_start_index: 81,
          segment_end_index: 81
        }
      },
      {
        evidence_id: 'E002',
        topic: 'gaming',
        subtopic: 'fps',
        type: 'MEASUREMENT',
        claim: 'FPS 60',
        source_excerpt: '60 fps',
        source_coordinates: {
          chunk_index: 2,
          segment_start_index: 200,
          segment_end_index: 200
        }
      }
    ];

    const result = DuplicateValidator.detect(evidenceList);

    expect(result.candidates).toHaveLength(0);
    expect(result.duplicatePairs).toHaveLength(0);
  });

  // ==========================================================
  // NEGATIVE CONTROL: Same source but different excerpt and context
  // ==========================================================

  test('NEGATIVE: Same source but different excerpt and context → PRESERVE', () => {
    const evidenceList: EvidenceItem[] = [
      {
        evidence_id: 'E001',
        topic: 'camera',
        subtopic: 'main_camera',
        type: 'MEASUREMENT',
        claim: 'Video 1080p 30 fps stabil',
        context: 'kamera utama',
        source_excerpt: 'video 1080p 30 fps stabil',
        source_coordinates: {
          chunk_index: 8,
          segment_start_index: 300,
          segment_end_index: 300
        }
      },
      {
        evidence_id: 'E002',
        topic: 'camera',
        subtopic: 'main_camera',
        type: 'MEASUREMENT',
        claim: 'Video 1080p 60 fps goyang',
        context: 'kamera utama',
        source_excerpt: 'video 1080p 60 fps goyang',
        source_coordinates: {
          chunk_index: 8,
          segment_start_index: 301,
          segment_end_index: 301
        }
      }
    ];

    const result = DuplicateValidator.detect(evidenceList);

    expect(result.candidates).toHaveLength(0);
    expect(result.duplicatePairs).toHaveLength(0);
  });
  // ==========================================================
  // D-09: Same excerpt + DIFFERENT subtopic → PRESERVE
  // ==========================================================

  test('D-09: Same excerpt + DIFFERENT subtopic (SHARED_PREDICATE_DUPLICATE_SPLIT replica) → PRESERVE', () => {
    const SAME_EXCERPT =
      'kamera selfie dan ultrawide yang perlu peningkatan, terutama di kondisi low light';

    const evidenceList: EvidenceItem[] = [
      {
        evidence_id: 'E201', topic: 'camera', subtopic: 'selfie', type: 'OPINION',
        claim: 'Kamera selfie perlu peningkatan, terutama di kondisi low light.',
        value: null, unit: null, context: 'kamera selfie dan ultrawide',
        comparison_target: null, reviewer_assessment: 'negative', certainty: 'explicit',
        source_excerpt: SAME_EXCERPT,
        source_coordinates: { chunk_index: 4, segment_start_index: 210, segment_end_index: 210 }
      },
      {
        evidence_id: 'E202', topic: 'camera', subtopic: 'ultrawide', type: 'OPINION',
        claim: 'Kamera ultrawide perlu peningkatan, terutama di kondisi low light.',
        value: null, unit: null, context: 'kamera selfie dan ultrawide',
        comparison_target: null, reviewer_assessment: 'negative', certainty: 'explicit',
        source_excerpt: SAME_EXCERPT,
        source_coordinates: { chunk_index: 4, segment_start_index: 210, segment_end_index: 210 }
      }
    ];

    const result = DuplicateValidator.detect(evidenceList);

    expect(result.candidates).toHaveLength(1);
    expect(result.duplicatePairs).toHaveLength(1);

    // Satu source occurrence dan excerpt identik tidak berarti
    // dua subjek berbeda boleh digabung menjadi satu evidence.
    expect(result.duplicatePairs[0]).toMatchObject({
      evidence_id_a: 'E201',
      evidence_id_b: 'E202',
      action: 'PRESERVE'
    });

    // Tidak boleh ada hasil merge yang menghilangkan identitas subjek.
    expect(result.duplicatePairs[0].mergedEvidence).toBeUndefined();
  });

  test('D-10: Same excerpt + different subtopic + DIFFERENT type → PRESERVE (edge case guard)', () => {
    const SAME_EXCERPT = 'tombol volume atas dan tombol volume bawah terasa agak keras';

    const evidenceList: EvidenceItem[] = [
      {
        evidence_id: 'E301', topic: 'design', subtopic: 'volume_up', type: 'FACT',
        claim: 'Tombol volume atas terasa agak keras.',
        value: null, unit: null, context: null,
        comparison_target: null, reviewer_assessment: null, certainty: 'explicit',
        source_excerpt: SAME_EXCERPT,
        source_coordinates: { chunk_index: 2, segment_start_index: 90, segment_end_index: 90 }
      },
      {
        evidence_id: 'E302', topic: 'design', subtopic: 'volume_down', type: 'OPINION',
        claim: 'Reviewer menilai tombol volume bawah terasa agak keras.',
        value: null, unit: null, context: null,
        comparison_target: null, reviewer_assessment: 'negative', certainty: 'explicit',
        source_excerpt: SAME_EXCERPT,
        source_coordinates: { chunk_index: 2, segment_start_index: 90, segment_end_index: 90 }
      }
    ];

    const result = DuplicateValidator.detect(evidenceList);

    expect(result.duplicatePairs).toHaveLength(1);
    expect(result.duplicatePairs[0].action).toBe('PRESERVE');
  });
    test('D-11: Same excerpt + different subtopic + SAME type, but DIFFERENT value → PRESERVE (not silently dropped)', () => {
    const SAME_EXCERPT = 'RAM 8 GB dan storage 256 GB tersedia di varian ini';

    const evidenceList: EvidenceItem[] = [
      {
        evidence_id: 'E401', topic: 'memory', subtopic: 'ram', type: 'FACT',
        claim: 'RAM 8 GB tersedia.',
        value: '8', unit: 'GB', context: null,
        comparison_target: null, reviewer_assessment: null, certainty: 'explicit',
        source_excerpt: SAME_EXCERPT,
        source_coordinates: { chunk_index: 3, segment_start_index: 150, segment_end_index: 150 }
      },
      {
        evidence_id: 'E402', topic: 'storage', subtopic: 'storage_capacity', type: 'FACT',
        claim: 'Storage 256 GB tersedia.',
        value: '256', unit: 'GB', context: null,
        comparison_target: null, reviewer_assessment: null, certainty: 'explicit',
        source_excerpt: SAME_EXCERPT,
        source_coordinates: { chunk_index: 3, segment_start_index: 150, segment_end_index: 150 }
      }
    ];

    const result = DuplicateValidator.detect(evidenceList);

    expect(result.duplicatePairs).toHaveLength(1);
    // Value berbeda (8 vs 256) → bukan SHARED_PREDICATE_DUPLICATE_SPLIT murni,
    // harus PRESERVE, bukan MERGE (yang akan membuang salah satu value diam-diam)
    expect(result.duplicatePairs[0].action).toBe('PRESERVE');
    expect(result.duplicatePairs[0].mergedEvidence).toBeUndefined();
  });

  test('D-12 (DOKUMENTASI PERILAKU SAAT INI — bukan assertion "benar"): Same excerpt + ONE subtopic null → jalur lama (KEEP_FIRST/KEEP_BEST), TIDAK masuk gate MERGE', () => {
    const SAME_EXCERPT =
      'kamera selfie dan ultrawide yang perlu peningkatan, terutama di kondisi low light';

    const evidenceList: EvidenceItem[] = [
      {
        evidence_id: 'E501', topic: 'camera', subtopic: 'selfie', type: 'OPINION',
        claim: 'Kamera selfie perlu peningkatan, terutama di kondisi low light.',
        value: null, unit: null, context: null,
        comparison_target: null, reviewer_assessment: 'negative', certainty: 'explicit',
        source_excerpt: SAME_EXCERPT,
        source_coordinates: { chunk_index: 4, segment_start_index: 210, segment_end_index: 210 }
      },
      {
        evidence_id: 'E502', topic: 'camera', subtopic: null, type: 'OPINION',
        claim: 'Kamera ultrawide perlu peningkatan, terutama di kondisi low light.',
        value: null, unit: null, context: null,
        comparison_target: null, reviewer_assessment: 'negative', certainty: 'explicit',
        source_excerpt: SAME_EXCERPT,
        source_coordinates: { chunk_index: 4, segment_start_index: 210, segment_end_index: 210 }
      }
    ];

    const result = DuplicateValidator.detect(evidenceList);

    expect(result.duplicatePairs).toHaveLength(1);
    // CATATAN: ini mendokumentasikan perilaku SAAT INI, bukan menyatakan
    // ini sudah benar. Kasus ini di luar cakupan gate MERGE (butuh kedua
    // subtopic terisi). Belum ada keputusan tim apakah perlu gate tambahan
    // untuk skenario ini -- lihat rangkuman audit bagian 9 (item terbuka).
    expect(result.duplicatePairs[0].action).not.toBe('MERGE');
  });
    // ==========================================================
  // D-13: excerpt identik + subtopic SAMA + attribute berbeda → PRESERVE
  // (replika E013/E014/E015 di pZ1z7jT170s, segmen 48)
  // ==========================================================
  const LAYAR_EXCERPT =
    'Menggunakan layar Super AMOLED berukuran 6,7 inci dengan resolusi Full HD+';
  const LAYAR_COORDS = { chunk_index: 1, segment_start_index: 48, segment_end_index: 48 };

  const makeLayar = (
    id: string,
    subtopic: string,
    attribute: string,
    value: number | null,
    unit: string | null
  ): EvidenceItem => ({
    evidence_id: id, topic: 'display', subtopic, type: 'FACT',
    claim: `Samsung Galaxy A18 ${attribute}`,
    value, unit, attribute, attribute_value: null,
    context: 'Samsung Galaxy A18', comparison_target: null,
    reviewer_assessment: null, certainty: 'explicit',
    source_excerpt: LAYAR_EXCERPT,
    source_coordinates: LAYAR_COORDS
  });

  test('D-13: subtopic sama, attribute berbeda (panel_type vs screen_size) → PRESERVE, tidak ada yang dibuang', () => {
    const result = DuplicateValidator.detect([
      makeLayar('E013', 'layar', 'panel_type', null, null),
      makeLayar('E014', 'layar', 'screen_size', 6.7, 'inci')
    ]);

    expect(result.duplicatePairs).toHaveLength(1);
    expect(result.duplicatePairs[0].action).toBe('PRESERVE');
    expect(result.duplicatePairs[0].keptId).toBeUndefined();
    expect(result.duplicatePairs[0].mergedEvidence).toBeUndefined();
  });

  test('D-13b: tiga fakta layar dari satu segmen → semua pasangan PRESERVE', () => {
    const result = DuplicateValidator.detect([
      makeLayar('E013', 'layar', 'panel_type', null, null),
      makeLayar('E014', 'layar', 'screen_size', 6.7, 'inci'),
      makeLayar('E015', 'resolusi', 'resolution', null, null)
    ]);

    expect(result.duplicatePairs).toHaveLength(3);
    for (const p of result.duplicatePairs) {
      expect(p.action).toBe('PRESERVE');
    }
  });

  test('D-13c (kontrol): attribute dan value sama → tetap dedup (KEEP_FIRST)', () => {
    const result = DuplicateValidator.detect([
      makeLayar('E100', 'layar', 'panel_type', null, null),
      makeLayar('E101', 'layar', 'panel_type', null, null)
    ]);

    expect(result.duplicatePairs).toHaveLength(1);
    expect(result.duplicatePairs[0]).toMatchObject({
      action: 'KEEP_FIRST',
      keptId: 'E100'
    });
  });

  test('D-13d: attribute sama, attribute_value berbeda → PRESERVE', () => {
    const a = makeLayar('E200', 'warna', 'color_option', null, null);
    const b = makeLayar('E201', 'warna', 'color_option', null, null);
    a.attribute_value = 'Black';
    b.attribute_value = 'Mint';

    const result = DuplicateValidator.detect([a, b]);
    expect(result.duplicatePairs[0].action).toBe('PRESERVE');
  });
});

describe('resolveSubstringOccurrence: type guard', () => {
  const COORDS = { chunk_index: 1, segment_start_index: 100, segment_end_index: 100 };

  const ev = (
    id: string,
    type: string,
    excerpt: string
  ): EvidenceItem => ({
    evidence_id: id,
    topic: 'camera',
    subtopic: 'main_camera',
    type,
    claim: `claim ${id}`,
    value: null,
    unit: null,
    context: null,
    comparison_target: null,
    reviewer_assessment: null,
    certainty: 'explicit',
    source_excerpt: excerpt,
    source_coordinates: COORDS
  });

  const LONG_OPINION =
    'reviewer menyayangkan kamera selfie baru bisa merekam video Full HD 30 fps';
  const SHORT_FACT =
    'kamera selfie baru bisa merekam video Full HD 30 fps';

  // ---------- Penjaga aktif: 4 kasus harus PRESERVE ----------

  test('FACT di-drop oleh OPINION → PRESERVE', () => {
    const result = DuplicateValidator.detect([
      ev('E_FACT', 'FACT', SHORT_FACT),
      ev('E_OPINION', 'OPINION', LONG_OPINION)
    ]);
    expect(result.duplicatePairs).toHaveLength(1);
    expect(result.duplicatePairs[0].action).toBe('PRESERVE');
    expect(result.duplicatePairs[0].keptId).toBeUndefined();
  });

  test('OBSERVATION di-drop oleh OPINION → PRESERVE', () => {
    const result = DuplicateValidator.detect([
      ev('E_OBS', 'OBSERVATION', 'gyro tidak memiliki masalah saat pengujian'),
      ev('E_OPINION', 'OPINION',
        'aman, presisinya mantap, jadi gyro tidak memiliki masalah saat pengujian')
    ]);
    expect(result.duplicatePairs).toHaveLength(1);
    expect(result.duplicatePairs[0].action).toBe('PRESERVE');
  });

  test('FACT di-drop oleh RECOMMENDATION → PRESERVE', () => {
    const result = DuplicateValidator.detect([
      ev('E_FACT', 'FACT', 'handphone 3 jutaan'),
      ev('E_REC', 'RECOMMENDATION',
        'handphone 3 jutaan dari Samsung yang mungkin bisa dipertimbangkan')
    ]);
    expect(result.duplicatePairs).toHaveLength(1);
    expect(result.duplicatePairs[0].action).toBe('PRESERVE');
  });

  test('FACT di-drop oleh OBSERVATION → PRESERVE', () => {
    const result = DuplicateValidator.detect([
      ev('E_FACT', 'FACT', 'punya IP rating IP67'),
      ev('E_OBS', 'OBSERVATION', 'punya IP rating IP67, ini sebuah upgrade')
    ]);
    expect(result.duplicatePairs).toHaveLength(1);
    expect(result.duplicatePairs[0].action).toBe('PRESERVE');
  });

  // ---------- Penjaga sengaja tidak diperluas: 3 kasus tetap KEEP_BEST ----------

  test('type sama, substring occurrence → tetap KEEP_BEST', () => {
    const result = DuplicateValidator.detect([
      ev('E_A', 'FACT', 'Exynos 1380'),
      ev('E_B', 'FACT', 'Sekelas Exynos 1380 yang berpaprikasi 5nm')
    ]);
    expect(result.duplicatePairs).toHaveLength(1);
    expect(result.duplicatePairs[0].action).toBe('KEEP_BEST');
    expect(result.duplicatePairs[0].keptId).toBe('E_B');
  });

  test('FACT kept, OPINION dropped → tetap KEEP_BEST (keputusan audit)', () => {
    const result = DuplicateValidator.detect([
      ev('E_FACT', 'FACT', 'dukungan software yang panjang hingga 6 tahun'),
      ev('E_OPINION', 'OPINION', 'dukungan software yang panjang')
    ]);
    expect(result.duplicatePairs).toHaveLength(1);
    expect(result.duplicatePairs[0].action).toBe('KEEP_BEST');
    expect(result.duplicatePairs[0].keptId).toBe('E_FACT');
  });

  test('MEASUREMENT kept, OPINION dropped → tetap KEEP_BEST', () => {
    const result = DuplicateValidator.detect([
      ev('E_MEAS', 'MEASUREMENT', 'refresh rate super mulus 120 Hz'),
      ev('E_OPINION', 'OPINION', 'refresh rate super mulus 120 Hz')
    ]);
    // Excerpt sama → jalur resolveIdenticalOccurrence, bukan substring.
    // Untuk menguji substring pada MEASUREMENT, pakai excerpt berbeda:
    const result2 = DuplicateValidator.detect([
      ev('E_MEAS', 'MEASUREMENT',
        'dengan refresh rate yang sudah super mulus 120 Hz'),
      ev('E_OPINION', 'OPINION', 'refresh rate yang sudah super mulus 120 Hz')
    ]);
    expect(result2.duplicatePairs).toHaveLength(1);
    expect(result2.duplicatePairs[0].action).toBe('KEEP_BEST');
    expect(result2.duplicatePairs[0].keptId).toBe('E_MEAS');
  });
});

import { shouldPreserveSubstring, shouldPreserveIdentical, applyTypeGuard } from '../duplicate';

const E = (id: string, type: string) => ({ evidence_id: id, type } as any);

describe('shouldPreserveSubstring', () => {
  test.each([
    ['OPINION', 'FACT', true], ['OPINION', 'OBSERVATION', true],
    ['RECOMMENDATION', 'FACT', true], ['OBSERVATION', 'FACT', true],
    ['FACT', 'COMPARISON', true], ['FACT', 'RECOMMENDATION', true],
    ['FACT', 'OPINION', false], ['MEASUREMENT', 'OPINION', false],
    ['FACT', 'FACT', false], ['OPINION', '', false]
  ])('kept=%s dropped=%s -> %s', (k, d, want) =>
    expect(shouldPreserveSubstring(E('k', k), E('d', d))).toBe(want));
});

describe('shouldPreserveIdentical', () => {
  test.each([
    ['OPINION', 'FACT', true], ['RECOMMENDATION', 'FACT', true],
    ['FACT', 'COMPARISON', true], ['FACT', 'RECOMMENDATION', true],
    ['OPINION', 'COMPARISON', true],
    ['MEASUREMENT', 'FACT', false], ['FACT', 'MEASUREMENT', false],
    ['FACT', 'CLAIM', false], ['COMPARISON', 'OBSERVATION', false],
    ['MEASUREMENT', 'OBSERVATION', false], ['FACT', 'OPINION', false],
    ['FACT', 'FACT', false], ['FACT', '', false]
  ])('kept=%s dropped=%s -> %s', (k, d, want) =>
    expect(shouldPreserveIdentical(E('k', k), E('d', d))).toBe(want));
});

describe('applyTypeGuard (jalur excerpt identik)', () => {
  const a = E('A', 'OPINION');
  const b = E('B', 'FACT');

  test('KEEP_FIRST yang membuang FACT -> PRESERVE', () => {
    const r = applyTypeGuard(
      { evidence_id_a: 'A', evidence_id_b: 'B', action: 'KEEP_FIRST', reason: 'x', keptId: 'A' } as any,
      a, b
    );
    expect(r.action).toBe('PRESERVE');
    expect(r.reason).not.toMatch(/substring occurrence/i);
  });

  test('KEEP_FIRST tanpa keptId dianggap A', () => {
    const r = applyTypeGuard(
      { evidence_id_a: 'A', evidence_id_b: 'B', action: 'KEEP_FIRST', reason: 'x' } as any,
      a, b
    );
    expect(r.action).toBe('PRESERVE');
  });

  test('KEEP_BEST yang membuang OPINION -> tetap KEEP_BEST', () => {
    const r = applyTypeGuard(
      { evidence_id_a: 'B', evidence_id_b: 'A', action: 'KEEP_BEST', reason: 'x', keptId: 'B' } as any,
      b, a
    );
    expect(r.action).toBe('KEEP_BEST');
  });

    test('FACT kept, RECOMMENDATION dropped -> PRESERVE', () => {
    const r = applyTypeGuard(
      { evidence_id_a: 'F', evidence_id_b: 'R', action: 'KEEP_FIRST', reason: 'x', keptId: 'F' } as any,
      E('F', 'FACT'), E('R', 'RECOMMENDATION')
    );
    expect(r.action).toBe('PRESERVE');
  });

  test('FACT kept, MEASUREMENT dropped -> tetap KEEP_FIRST (duplikat sah)', () => {
    const r = applyTypeGuard(
      { evidence_id_a: 'F', evidence_id_b: 'M', action: 'KEEP_FIRST', reason: 'x', keptId: 'F' } as any,
      E('F', 'FACT'), E('M', 'MEASUREMENT')
    );
    expect(r.action).toBe('KEEP_FIRST');
  });

  test('FACT kept, CLAIM dropped -> tetap KEEP_FIRST (CLAIM tidak distinct di jalur identik)', () => {
    const r = applyTypeGuard(
      { evidence_id_a: 'F', evidence_id_b: 'C', action: 'KEEP_FIRST', reason: 'x', keptId: 'F' } as any,
      E('F', 'FACT'), E('C', 'CLAIM')
    );
    expect(r.action).toBe('KEEP_FIRST');
  });

  test('resolusi ber-reason substring occurrence tidak disentuh pembungkus', () => {
    const res = {
      evidence_id_a: 'F', evidence_id_b: 'O', action: 'KEEP_BEST',
      reason: 'Source occurrence sama, excerpt berbeda dengan pola substring (substring occurrence).',
      keptId: 'F'
    } as any;
    expect(applyTypeGuard(res, E('F', 'FACT'), E('O', 'OPINION'))).toBe(res);
  });

  test('type sama dan PRESERVE/MERGE tidak disentuh', () => {
    const same = { evidence_id_a: 'A', evidence_id_b: 'B', action: 'KEEP_FIRST', reason: 'x', keptId: 'A' } as any;
    expect(applyTypeGuard(same, E('A', 'FACT'), E('B', 'FACT'))).toBe(same);

    const pres = { evidence_id_a: 'A', evidence_id_b: 'B', action: 'PRESERVE', reason: 'x' } as any;
    expect(applyTypeGuard(pres, a, b)).toBe(pres);
  });
});

describe('type guard: jalur excerpt identik (integrasi)', () => {
  const coords = (chunk: number) => ({
    chunk_index: chunk,
    segment_start_index: 42,
    segment_end_index: 42
  });

  test('OPINION (chunk 1) vs FACT (chunk 2), subtopic sama -> PRESERVE, bukan KEEP_FIRST', () => {
    const evidenceList: EvidenceItem[] = [
      {
        evidence_id: 'E001',
        topic: 'storage',
        subtopic: 'ufs',
        type: 'OPINION',
        claim: 'Reviewer menyayangkan varian 128 GB masih pakai UFS 2.2',
        source_excerpt: 'untuk varian yang 128 itu sayangnya dia masih pakai UFS 2.2',
        context: null,
        source_coordinates: coords(1)
      } as any,
      {
        evidence_id: 'E002',
        topic: 'storage',
        subtopic: 'ufs',
        type: 'FACT',
        claim: 'Varian 128 GB menggunakan UFS 2.2',
        source_excerpt: 'untuk varian yang 128 itu sayangnya dia masih pakai UFS 2.2',
        context: null,
        source_coordinates: coords(2)
      } as any
    ];

    const result = DuplicateValidator.detect(evidenceList);
    expect(result.duplicatePairs).toHaveLength(1);
    expect(result.duplicatePairs[0].action).toBe('PRESERVE');
  });

  test('FACT (chunk 1) vs OPINION (chunk 2), subtopic sama -> bukan PRESERVE, keptId = FACT', () => {
    const evidenceList: EvidenceItem[] = [
      {
        evidence_id: 'E001',
        topic: 'storage',
        subtopic: 'ufs',
        type: 'FACT',
        claim: 'Varian 128 GB menggunakan UFS 2.2',
        source_excerpt: 'untuk varian yang 128 itu sayangnya dia masih pakai UFS 2.2',
        context: null,
        source_coordinates: coords(1)
      } as any,
      {
        evidence_id: 'E002',
        topic: 'storage',
        subtopic: 'ufs',
        type: 'OPINION',
        claim: 'Reviewer menyayangkan varian 128 GB masih pakai UFS 2.2',
        source_excerpt: 'untuk varian yang 128 itu sayangnya dia masih pakai UFS 2.2',
        context: null,
        source_coordinates: coords(2)
      } as any
    ];

    const result = DuplicateValidator.detect(evidenceList);
    expect(result.duplicatePairs).toHaveLength(1);
    expect(result.duplicatePairs[0].action).not.toBe('PRESERVE');
    expect(result.duplicatePairs[0].keptId).toBe('E001');
  });

  test('FACT kept, COMPARISON dropped pada substring -> PRESERVE', () => {
    const evidenceList: EvidenceItem[] = [
      {
        evidence_id: 'E001',
        topic: 'performance',
        subtopic: 'storage',
        type: 'FACT',
        claim: 'Poco X8 menggunakan UFS 3.1',
        source_excerpt: 'si X8 ini sendiri masih ada upgrade di bagian tipe storage yang udah pakai UFS 3.1',
        context: null,
        source_coordinates: coords(1)
      } as any,
      {
        evidence_id: 'E002',
        topic: 'performance',
        subtopic: 'storage',
        type: 'COMPARISON',
        claim: 'Poco X8 mendapat upgrade tipe storage dibanding Poco X7',
        source_excerpt: 'si X8 ini sendiri masih ada upgrade di bagian tipe storage',
        context: null,
        source_coordinates: coords(1)
      } as any
    ];

    const result = DuplicateValidator.detect(evidenceList);
    expect(result.duplicatePairs).toHaveLength(1);
    expect(result.duplicatePairs[0].action).toBe('PRESERVE');
  });
});
