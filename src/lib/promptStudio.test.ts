import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCreditCost,
  validateBannerForm,
  buildGeminiPromptInstructions,
  formatRemainingDurationId,
  INITIAL_FORM_STATE,
  isAllowedImageMime,
  isAllowedAudioMime,
  normalizeAudioMime,
} from './promptStudio';

test('calculateCreditCost computes base and multimodal surcharges accurately', () => {
  assert.equal(calculateCreditCost({ hasAudio: false, hasDataImages: false }), 1);
  assert.equal(calculateCreditCost({ hasAudio: true, hasDataImages: false }), 4);
  assert.equal(calculateCreditCost({ hasAudio: false, hasDataImages: true }), 3);
  assert.equal(calculateCreditCost({ hasAudio: true, hasDataImages: true }), 6);
});

test('validateBannerForm requires judulUtama unless audio or data image is provided', () => {
  const emptyRes = validateBannerForm(INITIAL_FORM_STATE, {
    hasAudio: false,
    hasDataImages: false,
  });
  assert.equal(emptyRes.valid, false);
  assert.ok(emptyRes.errors.judulUtama);

  const audioOnlyRes = validateBannerForm(INITIAL_FORM_STATE, {
    hasAudio: true,
    hasDataImages: false,
  });
  assert.equal(audioOnlyRes.valid, true);

  const imageOnlyRes = validateBannerForm(INITIAL_FORM_STATE, {
    hasAudio: false,
    hasDataImages: true,
  });
  assert.equal(imageOnlyRes.valid, true);

  const titleRes = validateBannerForm(
    { ...INITIAL_FORM_STATE, judulUtama: 'Promo Merdeka 50%' },
    { hasAudio: false, hasDataImages: false }
  );
  assert.equal(titleRes.valid, true);
});

test('validateBannerForm enforces max character bounds', () => {
  const longTitle = 'A'.repeat(141);
  const res = validateBannerForm({ ...INITIAL_FORM_STATE, judulUtama: longTitle });
  assert.equal(res.valid, false);
  assert.ok(res.errors.judulUtama);
});

test('buildGeminiPromptInstructions formats all 7 sections cleanly', () => {
  const output = buildGeminiPromptInstructions(
    {
      ...INITIAL_FORM_STATE,
      judulUtama: 'Grand Opening Kopi Senja',
      whatsapp: '081234567890',
      ukuran: '3x1m',
      warnaDominan: 'Cokelat Tua & Krem',
      temaDesain: 'Kuliner Hangat & Menggugah',
    },
    {
      logoCount: 1,
      productPhotoCount: 2,
      referenceCount: 1,
      dataImageCount: 1,
      hasAudio: true,
    }
  );
  assert.match(output, /1\. DATA INFORMASI \(TEKS\):/);
  assert.match(output, /Grand Opening Kopi Senja/);
  assert.match(output, /081234567890/);
  assert.match(output, /Jumlah Upload Logo terlampir: 1/);
  assert.match(output, /3x1m/);
  assert.match(output, /Lampiran audio disertakan/);
  assert.match(output, /1 gambar data\/referensi/);
});

test('formatRemainingDurationId formats months and days accurately', () => {
  const now = 1_700_000_000_000;
  const dayMs = 24 * 60 * 60 * 1000;
  assert.equal(formatRemainingDurationId(now + 84 * dayMs, now), '2 bln 24 hr');
  assert.equal(formatRemainingDurationId(now + 60 * dayMs, now), '2 bln');
  assert.equal(formatRemainingDurationId(now + 12 * dayMs, now), '12 hr');
  assert.equal(formatRemainingDurationId(now - 1000, now), 'Masa Aktif Habis');
});

test('MIME type helpers allow valid formats and reject invalid ones', () => {
  assert.equal(isAllowedImageMime('image/png'), true);
  assert.equal(isAllowedImageMime('image/webp'), true);
  assert.equal(isAllowedImageMime('application/pdf'), false);
  assert.equal(isAllowedAudioMime('audio/webm;codecs=opus'), true);
  assert.equal(isAllowedAudioMime('audio/mpeg'), true);
  assert.equal(isAllowedAudioMime('video/mp4'), false);
  assert.equal(normalizeAudioMime('audio/m4a'), 'audio/mp4');
  assert.equal(normalizeAudioMime('audio/webm;codecs=opus'), 'audio/webm');
});
