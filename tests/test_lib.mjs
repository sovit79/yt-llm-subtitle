import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import '../lib.js';

const L = globalThis.YTSubLib;
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');

// --- buildEndpoint ----------------------------------------------------------
assert.equal(L.buildEndpoint('https://api.openai.com/v1'), 'https://api.openai.com/v1/chat/completions');
assert.equal(L.buildEndpoint('https://api.openai.com/v1/'), 'https://api.openai.com/v1/chat/completions');
assert.equal(L.buildEndpoint('https://api.openai.com/v1/chat/completions'), 'https://api.openai.com/v1/chat/completions');
assert.equal(L.buildEndpoint('https://api.openai.com/v1/chat/completions/'), 'https://api.openai.com/v1/chat/completions');
assert.equal(L.buildEndpoint('http://127.0.0.1:8788'), 'http://127.0.0.1:8788/v1/chat/completions');
assert.equal(L.buildEndpoint('https://opencode.ai/zen/go/v1'), 'https://opencode.ai/zen/go/v1/chat/completions');
assert.equal(L.buildEndpoint('https://generativelanguage.googleapis.com/v1beta/openai'), 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions');
assert.equal(L.buildEndpoint('https://api.z.ai/api/paas/v4'), 'https://api.z.ai/api/paas/v4/chat/completions');
assert.equal(L.buildEndpoint('https://api.kilo.ai/api/gateway'), 'https://api.kilo.ai/api/gateway/chat/completions');
assert.equal(L.buildEndpoint('https://api.openai.com'), 'https://api.openai.com/v1/chat/completions');
assert.equal(L.buildEndpoint('https://api.openai.com/'), 'https://api.openai.com/v1/chat/completions');
assert.equal(
  L.buildEndpoint('https://x.openai.azure.com/openai/deployments/d/chat/completions?api-version=2024-10-21'),
  'https://x.openai.azure.com/openai/deployments/d/chat/completions?api-version=2024-10-21'
);
assert.equal(L.buildEndpoint('https://host/v1?api-version=x'), 'https://host/v1/chat/completions?api-version=x');
assert.equal(L.buildEndpoint('"https://api.openai.com/v1"'), 'https://api.openai.com/v1/chat/completions');
assert.equal(L.buildEndpoint(''), '');
// Every provider in the Hermes catalog must map to its real chat endpoint.
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'hermes-llms.json'), 'utf8'));
assert.ok(Array.isArray(catalog.providers) && catalog.providers.length >= 30);
for (const prov of catalog.providers) {
  const expected = String(prov.baseUrl).replace(/\/+$/, '') + '/chat/completions';
  assert.equal(L.buildEndpoint(prov.baseUrl), expected, `provider ${prov.id} endpoint`);
}
// trusted caption URL check
for (const u of ['https://www.youtube.com/api/timedtext?x=1', 'https://manifest.googlevideo.com/api/manifest/timedtext', '/api/timedtext?v=1', 'https://video.google.com/timedtext']) {
  assert.equal(L.isTrustedCaptionUrl(u), true, u);
}
for (const u of ['https://evil.example/timedtext', 'https://youtube.com.evil.example/x', 'http://localhost:8080/x', 'javascript:alert(1)', '']) {
  assert.equal(L.isTrustedCaptionUrl(u), false, u);
}

// --- parseJson3 -------------------------------------------------------------
const json3 = {
  events: [
    { tStartMs: 0, dDurationMs: 1000, segs: [{ utf8: 'Hello' }, { utf8: ' world' }] },
    { tStartMs: 1200, dDurationMs: 5000, segs: [{ utf8: 'Hello world' }] },
    { tStartMs: 2500, dDurationMs: 900, segs: [{ utf8: 'Second\nline' }] },
    { tStartMs: 4000, segs: [{ utf8: 'No duration' }] },
    { tStartMs: 5000, dDurationMs: 100, segs: [{ utf8: '   ' }] },
    { tStartMs: 5200, dDurationMs: 800, segs: [{ utf8: 'Last' }] }
  ]
};
const cues = L.parseJson3(json3);
assert.equal(cues.length, 5);
assert.equal(cues[0].text, 'Hello world');
assert.equal(cues[0].end, 1000);
assert.equal(cues[1].text, 'Hello world');
assert.equal(cues[1].end, 2500, 'overlap should clamp to next start');
assert.equal(cues[2].text, 'Second line');
assert.equal(cues[3].start, 4000);
assert.equal(cues[3].end, 5200, 'missing duration ends at next start');
assert.equal(cues[4].text, 'Last');
assert.equal(cues[4].end, 6000);

// consecutive rolling duplicate is dropped
const dedup = L.parseJson3({
  events: [
    { tStartMs: 1000, dDurationMs: 500, segs: [{ utf8: 'same' }] },
    { tStartMs: 1050, dDurationMs: 500, segs: [{ utf8: 'same' }] },
    { tStartMs: 2000, dDurationMs: 500, segs: [{ utf8: 'next' }] }
  ]
});
assert.equal(dedup.length, 2);
assert.equal(dedup[0].text, 'same');

// --- XML fallback -----------------------------------------------------------
const xml = '<transcript><text start="1.5" dur="2.0">Hello &amp; welcome<br/>to the show</text><text start="4" dur="1.2">Bye &lt;3</text></transcript>';
const xcues = L.parseTimedTextXml(xml);
assert.equal(xcues.length, 2);
assert.equal(xcues[0].start, 1500);
assert.equal(xcues[0].end, 3500);
assert.equal(xcues[0].text, 'Hello & welcome to the show');
assert.equal(xcues[1].text, 'Bye <3');

// parseTimedText auto-detects both formats
assert.equal(L.parseTimedText(JSON.stringify(json3)).length, 5);
assert.equal(L.parseTimedText(xml).length, 2);
assert.deepEqual(L.parseTimedText('not subtitles'), []);

// --- pickTrack --------------------------------------------------------------
const tracks = [
  { baseUrl: 'u-en', languageCode: 'en', kind: '', vssId: '.en' },
  { baseUrl: 'u-en-asr', languageCode: 'en', kind: 'asr', vssId: 'a.en' },
  { baseUrl: 'u-ko', languageCode: 'ko', kind: '', vssId: '.ko' },
  { baseUrl: 'u-ja-asr', languageCode: 'ja', kind: 'asr', vssId: 'a.ja' }
];
assert.equal(L.pickTrack(tracks, 'auto', 'en').baseUrl, 'u-en', 'manual track of default audio language');
assert.equal(L.pickTrack(tracks, 'auto', 'ja').baseUrl, 'u-ja-asr', 'falls back to ASR in that language');
assert.equal(L.pickTrack(tracks, 'auto', 'de').baseUrl, 'u-en', 'manual track preferred over ASR when unknown');
assert.equal(L.pickTrack(tracks, 'ko', '').baseUrl, 'u-ko');
assert.equal(L.pickTrack(tracks, 'ja', '').baseUrl, 'u-ja-asr');
assert.equal(L.pickTrack(tracks, 'fr', ''), null);
assert.equal(L.pickTrack([], 'auto', 'en'), null);
// auto source with no defaultAudioLanguage / no ASR track: don't trust the
// locale-dependent captionTracks order; use the title's script to find the original language.
const autoTracks = [
  ['ms', '.ms'], ['es', '.es'], ['en', '.en'], ['id', '.id'], ['ja', '.ja'],
  ['zh-Hans', '.zh-Hans'], ['zh-Hant', '.zh-Hant'], ['th', '.th'], ['fr', '.fr'], ['ko', '.ko']
].map(([languageCode, vssId]) => ({ languageCode, vssId, kind: '', baseUrl: 'u-' + languageCode }));
assert.equal(L.pickTrack(autoTracks, 'auto', '', '礦山苦役，卻意外獲得混沌至寶，從此逆天改命！').languageCode, 'zh-Hant');
assert.equal(L.pickTrack(autoTracks, 'auto', '', '矿山苦役，却意外获得混沌至宝，从此逆天改命！').languageCode, 'zh-Hans');
assert.equal(L.pickTrack(autoTracks, 'auto', '', '한국 드라마 예고편').languageCode, 'ko');
assert.equal(L.pickTrack(autoTracks, 'auto', '', '日本語のニュース').languageCode, 'ja');
assert.equal(L.pickTrack(autoTracks, 'auto', 'en', '礦山苦役').languageCode, 'en', 'defaultAudioLanguage wins when present');
assert.equal(L.pickTrack(autoTracks, 'auto', '', 'El mejor video para todos').languageCode, 'es');
assert.equal(L.pickTrack(autoTracks, 'auto', '', '').languageCode, 'ms');
assert.deepEqual(L.detectTextLanguageCandidates(''), []);
assert.deepEqual(L.detectTextLanguageCandidates('Hello world'), ['en']);

// --- chunkCues --------------------------------------------------------------
const many = Array.from({ length: 35 }, (_, i) => ({ start: i * 1000, end: i * 1000 + 900, text: `line ${i}` }));
const chunks = L.chunkCues(many, 14, 1000);
assert.equal(chunks.flat().length, 35);
assert.deepEqual(chunks.flat(), Array.from({ length: 35 }, (_, i) => i));
assert.ok(chunks.every((c) => c.length > 0 && c.length <= 14));
const smallCharChunks = L.chunkCues(
  Array.from({ length: 6 }, (_, i) => ({ text: 'x'.repeat(200) })),
  99,
  500
);
assert.ok(smallCharChunks.length >= 3, 'char limit forces smaller chunks');

// --- buildMessages ----------------------------------------------------------
const msgs = L.buildMessages([{ i: 0, text: 'Hello' }, { i: 1, text: 'World' }], '한국어', '영어');
assert.equal(msgs.length, 2);
assert.equal(msgs[0].role, 'system');
assert.match(msgs[0].content, /한국어/);
assert.match(msgs[0].content, /JSON array/);
assert.ok(!/Style requirement/.test(msgs[0].content), 'default call has no style rule');
const cuteMsgs = L.buildMessages([{ i: 0, text: 'Hello' }], '한국어', '영어', L.stylePrompt('cute'));
assert.match(cuteMsgs[0].content, /Style requirement/);
assert.match(cuteMsgs[0].content, /Cute, playful/);
const ssangMsgs = L.buildMessages([{ i: 0, text: 'Hello' }], '한국어', '영어', L.stylePrompt('ssangnamja'));
assert.match(ssangMsgs[0].content, /상남자|쌍남자/);
const customStyle = L.stylePrompt('custom', '90년대 예능 자막처럼 재치있게');
assert.match(customStyle, /90년대 예능 자막처럼 재치있게/);
assert.equal(L.stylePrompt('custom', '   '), '');
assert.equal(L.stylePrompt('unknown', 'x'), '');
// user-language detection (use the real mixed-case target codes, incl. zh-Hant)
const targetCodes = ['ko', 'en', 'ja', 'zh', 'zh-Hant', 'es', 'fr'];
assert.equal(L.pickTargetLangForLocale('ko-KR', targetCodes), 'ko');
assert.equal(L.pickTargetLangForLocale('en-US', targetCodes), 'en');
assert.equal(L.pickTargetLangForLocale('zh-TW', targetCodes), 'zh-Hant');
assert.equal(L.pickTargetLangForLocale('zh-HK', targetCodes), 'zh-Hant');
assert.equal(L.pickTargetLangForLocale('zh-MO', targetCodes), 'zh-Hant');
assert.equal(L.pickTargetLangForLocale('zh-Hant', targetCodes), 'zh-Hant');
assert.equal(L.pickTargetLangForLocale('zh-CN', targetCodes), 'zh');
assert.equal(L.pickTargetLangForLocale('fr-CA', targetCodes), 'fr');
assert.equal(L.pickTargetLangForLocale('de-DE', targetCodes), 'en');
assert.equal(L.pickTargetLangForLocale('', targetCodes), 'en');
assert.equal(L.pickTargetLangForLocale('zh-TW', ['ko', 'zh-Hant']), 'zh-Hant');
assert.equal(L.pickTargetLangForLocale('zh-TW', ['ko', 'zh-hant']), 'zh-hant', 'legacy lowercase list still matches');
// same-language check incl. Chinese script variants
assert.equal(L.sameLanguage('en-US', 'en'), true);
assert.equal(L.sameLanguage('ko-KR', 'ko'), true);
assert.equal(L.sameLanguage('en', 'ko'), false);
assert.equal(L.sameLanguage('zh-TW', 'zh-Hant'), true);
assert.equal(L.sameLanguage('zh-HK', 'zh-Hant'), true);
assert.equal(L.sameLanguage('zh-Hant', 'zh-Hant'), true);
assert.equal(L.sameLanguage('zh-Hant', 'zh'), false);
assert.equal(L.sameLanguage('zh-CN', 'zh-Hant'), false);
assert.equal(L.sameLanguage('zh-Hans', 'zh'), true);
assert.equal(L.sameLanguage('zh-CN', 'zh'), true);
assert.equal(L.sameLanguage('zh', 'zh-Hant'), false);
// regression: a Chinese track is NOT the same language as a non-Chinese target
for (const zh of ['zh', 'zh-Hans', 'zh-CN', 'zh-Hant', 'zh-TW', 'zh-HK']) {
  for (const tg of ['ko', 'en', 'ja', 'es']) {
    assert.equal(L.sameLanguage(zh, tg), false, `${zh} vs ${tg} must not be same language`);
    assert.equal(L.sameLanguage(tg, zh), false, `${tg} vs ${zh} must not be same language`);
  }
}
// YouTube transcript hl mapping (including composite Chinese tags)
assert.equal(L.pickTranscriptUiLang('zh-Hant-TW'), 'zh-TW');
assert.equal(L.pickTranscriptUiLang('zh-Hant'), 'zh-TW');
assert.equal(L.pickTranscriptUiLang('zh-Hans-CN'), 'zh-CN');
assert.equal(L.pickTranscriptUiLang('zh'), 'zh-CN');
assert.equal(L.pickTranscriptUiLang('ko-KR'), 'ko');
assert.equal(L.pickTranscriptUiLang(''), 'en');
const parsedUser = JSON.parse(msgs[1].content);
assert.deepEqual(parsedUser, [{ i: 0, t: 'Hello' }, { i: 1, t: 'World' }]);

// --- parseLLMResponse -------------------------------------------------------
const okPlain = L.parseLLMResponse('[{"i":0,"t":"안녕"},{"i":1,"t":"세계"}]', [0, 1]);
assert.equal(okPlain.ok, true);
assert.deepEqual(okPlain.map, { 0: '안녕', 1: '세계' });

const okFence = L.parseLLMResponse('```json\n[{"i":2,"t":"둘"}]\n```', [2]);
assert.equal(okFence.ok, true);
assert.equal(okFence.map[2], '둘');

const okProse = L.parseLLMResponse('Here you go:\n[{"i":0,"t":"하나"}]\nDone.', [0]);
assert.equal(okProse.ok, true);
assert.equal(okProse.map[0], '하나');

const okWrapper = L.parseLLMResponse('{"translations":[{"i":0,"t":"일"}]}', [0]);
assert.equal(okWrapper.ok, true);
assert.equal(okWrapper.map[0], '일');

const okTextKey = L.parseLLMResponse('[{"i":0,"text":"일"},{"i":1,"t":"이"}]', [0, 1]);
assert.equal(okTextKey.ok, true);
assert.equal(okTextKey.map[0], '일');

const missing = L.parseLLMResponse('[{"i":0,"t":"일"}]', [0, 1]);
assert.equal(missing.ok, false);
assert.match(missing.error, /빠진 줄/);

const bad = L.parseLLMResponse('no json at all', [0]);
assert.equal(bad.ok, false);
assert.match(bad.error, /JSON/);

const empty = L.parseLLMResponse('', [0]);
assert.equal(empty.ok, false);

// --- transcript panel helpers (2026 path) ----------------------------------
assert.equal(L.encodeTranscriptParams('iG9CE55wbtY'), 'qgkPCgtpRzlDRTU1d2J0WRgB');
assert.equal(L.inferSourceLanguage([{ languageCode: 'de', kind: '' }, { languageCode: 'en', kind: 'asr' }], ''), 'en');
assert.equal(L.inferSourceLanguage([{ languageCode: 'de', kind: '' }], 'ja'), 'ja');
assert.equal(L.inferSourceLanguage([{ languageCode: 'de', kind: '' }], ''), '');

const panel = {
  content: {
    engagementPanelSectionListRenderer: {
      content: {
        sectionListRenderer: {
          contents: [
            {
              itemSectionRenderer: {
                contents: [
                  {
                    macroMarkersPanelItemViewModel: {
                      item: {
                        timelineItemViewModel: {
                          timestamp: '0:27',
                          contentItems: [
                            { transcriptSegmentViewModel: { simpleText: 'Good morning.' } }
                          ]
                        }
                      }
                    }
                  },
                  {
                    macroMarkersPanelItemViewModel: {
                      item: {
                        timelineItemViewModel: {
                          timestamp: '0:35',
                          contentItems: [
                            { transcriptSegmentViewModel: { simpleText: 'In fact, I am leaving.' } }
                          ]
                        }
                      }
                    }
                  }
                ]
              }
            },
            {
              itemSectionRenderer: {
                contents: [
                  {
                    macroMarkersPanelItemViewModel: {
                      item: {
                        timelineItemViewModel: {
                          timestamp: '0:48',
                          contentItems: [
                            { transcriptSegmentViewModel: { simpleText: 'One is creativity.' } },
                            { transcriptSegmentViewModel: { simpleText: 'And range.' } }
                          ]
                        }
                      }
                    }
                  }
                ]
              }
            }
          ]
        }
      }
    }
  },
  frameworkUpdates: {
    entityBatchUpdate: {
      mutations: [
        {
          payload: {
            timedMarkersListSyncEntity: {
              timedListData: {
                sections: [
                  {
                    timedSyncDataList: [
                      { videoTimeMs: '0' },
                      { videoTimeMs: '27103', endTimeMs: '35729' },
                      { videoTimeMs: '35753', endTimeMs: '37245' }
                    ]
                  },
                  {
                    timedSyncDataList: [
                      { videoTimeMs: '42000' },
                      { videoTimeMs: '48997', endTimeMs: '60555' }
                    ]
                  }
                ]
              }
            }
          }
        }
      ]
    }
  }
};
const pcues = L.parseTranscriptPanel(panel);
assert.equal(pcues.length, 3);
assert.deepEqual(
  pcues.map((c) => [c.start, c.end, c.text]),
  [
    [27103, 35729, 'Good morning.'],
    [35753, 37245, 'In fact, I am leaving.'],
    [48997, 60555, 'One is creativity. And range.']
  ]
);
assert.deepEqual(L.parseTranscriptPanel({}), []);
assert.deepEqual(L.parseTranscriptPanel(null), []);
// Textless placeholder rows still occupy a timedSyncDataList slot; the old
// parser dropped them before aligning, shifting caption timestamps forward.
const row = (text) => ({
  macroMarkersPanelItemViewModel: { item: { timelineItemViewModel: { contentItems: [{ transcriptSegmentViewModel: { simpleText: text } }] } } }
});
const textlessPanel = {
  content: {
    engagementPanelSectionListRenderer: {
      content: {
        sectionListRenderer: {
          contents: [
            {
              itemSectionRenderer: {
                contents: [row('First line'), row('   '), row('Third line'), row('Fourth line')]
              }
            }
          ]
        }
      }
    }
  },
  frameworkUpdates: {
    entityBatchUpdate: {
      mutations: [
        {
          payload: {
            timedMarkersListSyncEntity: {
              timedListData: {
                sections: [
                  {
                    timedSyncDataList: [
                      { videoTimeMs: '1000', endTimeMs: '2000' },
                      { videoTimeMs: '2000', endTimeMs: '3000' },
                      { videoTimeMs: '3000', endTimeMs: '4500' },
                      { videoTimeMs: '4500', endTimeMs: '6000' }
                    ]
                  }
                ]
              }
            }
          }
        }
      ]
    }
  }
};
const tcues = L.parseTranscriptPanel(textlessPanel);
assert.deepEqual(
  tcues.map((c) => [c.start, c.end, c.text]),
  [
    [1000, 2000, 'First line'],
    [3000, 4500, 'Third line'],
    [4500, 6000, 'Fourth line']
  ]
);

// --- request headers (opencode.ai needs x-opencode-session) -----------------
const ocHeaders = L.buildRequestHeaders('https://opencode.ai/zen/go/v1/chat/completions', 'oc_sk_test');
assert.equal(ocHeaders.Authorization, 'Bearer oc_sk_test');
assert.equal(ocHeaders['Content-Type'], 'application/json');
assert.ok(ocHeaders['x-opencode-session'], 'opencode host gets a session header');
assert.ok(ocHeaders['x-opencode-session'].startsWith('ses_'));
const ocHeaders2 = L.buildRequestHeaders('https://opencode.ai/zen/go/v1/chat/completions', 'k', 'ses_fixed');
assert.equal(ocHeaders2['x-opencode-session'], 'ses_fixed');
const oaHeaders = L.buildRequestHeaders('https://api.openai.com/v1/chat/completions', 'sk-test');
assert.equal(oaHeaders['x-opencode-session'], undefined);
assert.equal(L.isOpencodeEndpoint('https://opencode.ai/zen/go/v1/chat/completions'), true);
assert.equal(L.isOpencodeEndpoint('https://opencode.ai.evil.example/v1'), false);
assert.equal(L.isOpencodeEndpoint('not a url'), false);

// --- playback-position-first chunk plan -------------------------------------
const planCues = Array.from({ length: 10 }, (_, i) => ({ text: `line ${i}` }));
const planMid = L.buildChunkPlan(planCues, 5, 48, 4200);
// first chunk: small and starting at the playback position, forward only
assert.deepEqual(planMid[0], [5, 6, 7, 8]);
assert.deepEqual(planMid.flat().sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
// near the end: first chunk doesn't wrap backwards, earlier lines come after
const planEnd = L.buildChunkPlan(planCues, 9, 48, 4200);
assert.deepEqual(planEnd[0], [9]);
assert.deepEqual(planEnd[1], [0, 1, 2, 3, 4, 5, 6, 7, 8]);
// start at 0 keeps order and puts a fast first chunk first
const planZero = L.buildChunkPlan(planCues, 0, 48, 4200);
assert.deepEqual(planZero[0], [0, 1, 2, 3]);
assert.deepEqual(planZero.flat(), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
assert.deepEqual(L.buildChunkPlan([], 0, 48, 4200), []);
// long lines don't split the first cue; first chunk stays within char budget when possible
const longCues = Array.from({ length: 6 }, (_, i) => ({ text: 'x'.repeat(400) + i }));
const planLong = L.buildChunkPlan(longCues, 2, 48, 4200);
assert.deepEqual(planLong[0], [2]);

// --- refineCuesForSync (fine-grained timing from coarse transcript rows) -----
const tedRow = [
  {
    start: 27103,
    end: 35729,
    text: "Good morning. How are you? (Audience) Good. It's been great, hasn't it? I've been blown away by the whole thing."
  }
];
const refined = L.refineCuesForSync(tedRow);
assert.ok(refined.length >= 4, 'multi-sentence row is split');
assert.equal(refined[0].start, 27103);
assert.equal(refined[refined.length - 1].end, 35729);
assert.equal(refined[0].text, 'Good morning.');
for (let i = 1; i < refined.length; i++) {
  assert.equal(refined[i].start, refined[i - 1].end, 'split cues are contiguous');
  assert.ok(refined[i].end > refined[i].start);
}
assert.equal(refined.map((c) => c.text).join(' ').replace(/\s+/g, ' '), tedRow[0].text);
assert.deepEqual(L.splitSentenceText('Dr. Smith went home. He slept.'), ['Dr. Smith went home.', 'He slept.']);
assert.deepEqual(L.splitSentenceText('안녕하세요. 오늘은 좋은 날이에요! 진짜요?'), [
  '안녕하세요.',
  '오늘은 좋은 날이에요!',
  '진짜요?'
]);
const longSentence =
  "One is the extraordinary evidence of human creativity in all of the presentations that we've had and in all of the people here.";
const refinedLong = L.refineCuesForSync([{ start: 0, end: 11558, text: longSentence }]);
assert.ok(refinedLong.length >= 2, 'over-long single sentence is split');
assert.equal(refinedLong[0].start, 0);
assert.equal(refinedLong[refinedLong.length - 1].end, 11558);
for (let i = 1; i < refinedLong.length; i++) assert.equal(refinedLong[i].start, refinedLong[i - 1].end);
for (const c of refinedLong) {
  assert.ok(c.end - c.start >= 800, 'no tiny fragments');
  assert.ok(c.end - c.start <= 6500, 'long sentence pieces stay near caption length');
}
assert.equal(refinedLong.map((c) => c.text).join(' ').replace(/\s+/g, ' '), longSentence);
const shortCue = [{ start: 0, end: 2500, text: 'One short line.' }];
assert.deepEqual(L.refineCuesForSync(shortCue), shortCue);
assert.deepEqual(L.refineCuesForSync([]), []);
// v1.9.5 short cuts: long CJK rows are split into short, readable cues
const koRow = [
  {
    start: 0,
    end: 6200,
    text: '그가 산업을 독점해 나라를 부유하게 만들 만큼 큰 부자가 바로 그 사람이군. 수완이 좋네, 나이가 몇이지'
  }
];
const refinedKo = L.refineCuesForSync(koRow);
assert.ok(refinedKo.length >= 3, 'long Korean row is cut into short cues');
assert.equal(refinedKo[0].start, 0);
assert.equal(refinedKo[refinedKo.length - 1].end, 6200);
for (const c of refinedKo) {
  assert.ok(c.text.length <= 32, 'refined cue stays short: ' + c.text.length);
  assert.ok(c.end - c.start >= 800, 'no flash-length cue');
}
for (let i = 1; i < refinedKo.length; i++) assert.equal(refinedKo[i].start, refinedKo[i - 1].end);
const zhRow = [{ start: 0, end: 7000, text: '他壟斷產業使國家富裕的富豪就是那個人。手腕真好，年齡是多少呢' }];
const refinedZh = L.refineCuesForSync(zhRow);
assert.ok(refinedZh.length >= 2, 'Chinese row with sentence break is split even without spaces');
assert.equal(refinedZh[0].start, 0);
assert.equal(refinedZh[refinedZh.length - 1].end, 7000);
assert.equal(refinedZh.map((c) => c.text).join(''), zhRow[0].text);
for (const c of refinedZh) assert.ok(c.text.length <= 32, 'Chinese cue stays short: ' + c.text.length);

// --- v1.9.5 sentence-by-sentence display of bundled translations -------------
const dCue = { start: 1000, end: 7000, text: '첫 문장입니다. 두 번째 문장이에요. 세 번째입니다.' };
const dPlan = L.buildDisplayPlan(dCue, 'First sentence. Second one here. Third sentence.');
assert.equal(dPlan.count, 3, 'three-sentence translation becomes three display slices');
assert.equal(dPlan.bounds[0], 1000);
assert.equal(dPlan.bounds[dPlan.count], 7000);
assert.ok(dPlan.bounds[1] > 1000 && dPlan.bounds[1] < dPlan.bounds[2] && dPlan.bounds[2] < 7000);
assert.equal(L.displaySliceAt(dPlan, 1100).tr, 'First sentence.');
assert.equal(L.displaySliceAt(dPlan, 4500).tr, 'Second one here.');
assert.equal(L.displaySliceAt(dPlan, 6900).tr, 'Third sentence.');
assert.equal(L.displaySliceAt(dPlan, 1100).index, 0);
assert.equal(L.displaySliceAt(dPlan, 6900).index, 2);
// original source line is cut proportionally to the translated sentence weights
const dOrigJoined = dPlan.orig.join(' ').replace(/\s+/g, '');
assert.equal(dOrigJoined, dCue.text.replace(/\s+/g, ''));
// a single-sentence translation is left intact
const onePlan = L.buildDisplayPlan({ start: 0, end: 3000, text: '來源一行。' }, '한 문장만 있습니다.');
assert.equal(onePlan.count, 1);
assert.equal(L.displaySliceAt(onePlan, 1500).tr, '한 문장만 있습니다.');
// no translation yet: original sentences are split for display
const oPlan = L.buildDisplayPlan({ start: 0, end: 6000, text: 'First line. Second line here.' }, '');
assert.equal(oPlan.count, 2);
assert.equal(L.displaySliceAt(oPlan, 500).o, 'First line.');
assert.equal(L.displaySliceAt(oPlan, 5900).o, 'Second line here.');
assert.equal(L.displaySliceAt(oPlan, 5900).tr, '');

// --- v1.9.6 display-time snap to original sentence weights --------------------
// CJK original with space-separated phrases (no sentence punctuation):
// original phrase weights 4:10:4 decide the boundaries, not the KO lengths.
const snapCue = { start: 209830, end: 218700, text: '刚满十九 空地凭空钻出个大活人 毫无征兆' };
const snapPlan = L.buildDisplayPlan(snapCue, '막 열아홉이 됐지. 빈터에서 갑자기 사람이 튀어나왔어. 예고도 없이', 48);
assert.equal(snapPlan.count, 3);
assert.deepEqual(snapPlan.bounds, [209830, 211801, 216729, 218700], 'boundaries follow original 4:10:4 weights');
assert.deepEqual(snapPlan.orig, ['刚满十九', '空地凭空钻出个大活人', '毫无征兆']);
assert.equal(L.displaySliceAt(snapPlan, 211000).tr, '막 열아홉이 됐지.');
assert.equal(L.displaySliceAt(snapPlan, 213000).tr, '빈터에서 갑자기 사람이 튀어나왔어.');
assert.equal(L.displaySliceAt(snapPlan, 218000).tr, '예고도 없이');
// sentence-count mismatch falls back to translation weights (bounds unchanged)
const misPlan = L.buildDisplayPlan(
  { start: 0, end: 9000, text: '第一个句子。第二个比较长的句子在这里。' },
  '첫 문장. 둘째 문장 여기. 셋째 문장.',
  48
);
assert.equal(misPlan.count, 3);
assert.deepEqual(misPlan.bounds, [0, 2077, 6231, 9000], 'count mismatch keeps translation-weight bounds');
// single unpunctuated translation of a multi-phrase original is cut to match
const cutPlan = L.buildDisplayPlan(
  { start: 209830, end: 218700, text: '刚满十九 空地凭空钻出个大活人 毫无征兆' },
  '막 열아홉이요 빈 땅에서 큰 사람이 툭 튀어나왔어 아무 징조도 없이',
  48
);
assert.equal(cutPlan.count, 3, 'unpunctuated translation is cut to the original phrase count');
assert.deepEqual(cutPlan.orig, ['刚满十九', '空地凭空钻出个大活人', '毫无征兆']);
assert.deepEqual(cutPlan.trans, ['막 열아홉이요', '빈 땅에서 큰 사람이 툭 튀어나왔어', '아무 징조도 없이']);
assert.equal(L.displaySliceAt(cutPlan, 211500).index, 0);
assert.equal(L.displaySliceAt(cutPlan, 213000).index, 1);
assert.equal(L.displaySliceAt(cutPlan, 218000).index, 2);

// --- v1.10.2: space-separated originals must not fragment the translation ---
const esPlan = L.buildDisplayPlan(
  { start: 0, end: 8000, text: 'Me portaré muy bien y volveré a la montaña del pino lobo esta noche' },
  '착하게 있을게요 오늘 밤 늑대소나무산으로 돌아갈게요',
  48
);
assert.equal(esPlan.count, 1, 'Spanish word-spaced original stays one slice');
assert.equal(L.displaySliceAt(esPlan, 4000).tr, '착하게 있을게요 오늘 밤 늑대소나무산으로 돌아갈게요');
// CJK one-character phrases merge instead of slicing per character
const zhTinyPlan = L.buildDisplayPlan(
  { start: 0, end: 6000, text: '我 来 了 朋 友 们 快 走 吧' },
  '나 왔어 친구들 빨리 가자',
  48
);
assert.ok(zhTinyPlan.count <= 2, 'tiny CJK phrases merge, got ' + zhTinyPlan.count);
for (const t of zhTinyPlan.trans) assert.ok(t.length >= 4, 'no 1-char slice: ' + t);
// truncated JSON salvages complete items and reports the missing tail
const salv = L.parseLLMResponse('[{"i":0,"t":"안녕"},{"i":1,"t":"세상"},{"i":2,"t":"잘', [0, 1, 2]);
assert.equal(salv.ok, false);
assert.equal(salv.map[0], '안녕');
assert.equal(salv.map[1], '세상');
assert.deepEqual(salv.missing, [2]);

// --- v1.10.3: source-language options come from actual tracks only ---------
const trackOpts = L.sourceLangOptions([
  { languageCode: 'zh-Hant', kind: '' },
  { languageCode: 'en', kind: 'asr' },
  { languageCode: 'en-US', kind: '' },
  { languageCode: 'es', kind: 'asr' },
  { languageCode: 'ko', kind: '' },
  { languageCode: '', kind: '' },
  null
]);
assert.deepEqual(trackOpts.map((o) => o.value), ['zh-Hant', 'en', 'es', 'ko'], 'deduped track languages only');
assert.equal(trackOpts.find((o) => o.value === 'es').asr, true, 'asr-only language marked');
assert.equal(trackOpts.find((o) => o.value === 'en').asr, false, 'manual+asr is not asr-only');
assert.equal(trackOpts.find((o) => o.value === 'en').hasAsr, true);
assert.deepEqual(L.sourceLangOptions([]), [], 'no tracks -> no options (auto only in UI)');
assert.equal(L.pickSourceLangOptionValue(trackOpts, 'es'), 'es');
assert.equal(L.pickSourceLangOptionValue(trackOpts, 'en-US'), 'en', 'region variant matches base option');
assert.equal(L.pickSourceLangOptionValue(trackOpts, 'ja'), 'auto', 'saved lang without track displays auto');
assert.equal(L.pickSourceLangOptionValue(trackOpts, 'auto'), 'auto');
assert.equal(L.canonicalSourceLang('zh-TW'), 'zh-Hant');
assert.equal(L.canonicalSourceLang('pt-BR'), 'pt');

// --- v1.10.5: rating banner only after real success -----------------------
const NOW = 1700000000000;
assert.equal(L.rateBannerEligible({ uses: 3, successes: 1 }, NOW), true, 'uses>=3 + success shows');
assert.equal(L.rateBannerEligible({ uses: 10, successes: 0 }, NOW), false, 'failure-only never shows');
assert.equal(L.rateBannerEligible({ uses: 2, successes: 5 }, NOW), false, 'uses<3 hidden');
assert.equal(L.rateBannerEligible({ uses: 3, successes: 1, clicked: true }, NOW), false, 'clicked permanent hide');
assert.equal(L.rateBannerEligible({ uses: 3, successes: 1, snoozeUntil: NOW + 1000 }, NOW), false, 'snoozed hidden');
assert.equal(L.rateBannerEligible({ uses: 3, successes: 1, snoozeUntil: NOW - 1000 }, NOW), true, 'snooze expired shows');
const legacy = L.normalizeRateState({ uses: 5, dismissed: true }, NOW);
assert.equal(legacy.dismissed, false, 'legacy dismissed migrates');
assert.equal(legacy.snoozeUntil, NOW + L.RATE_SNOOZE_MS, 'legacy dismissed -> 7d snooze');
assert.equal(L.rateBannerEligible({ uses: 5, successes: 1, dismissed: true }, NOW), false, 'legacy dismissed hidden during snooze');

// --- escalating snooze: each close widens the gap, 3rd close hides for good ---
assert.equal(legacy.dismissals, 0, 'legacy migration keeps dismissals at 0');
assert.equal(L.rateSnoozeMs(1), 7 * 86400000, '1st close snoozes 7d');
assert.equal(L.rateSnoozeMs(2), 30 * 86400000, '2nd close snoozes 30d');
assert.equal(L.rateSnoozeMs(3), 90 * 86400000, '3rd close snoozes 90d');
assert.equal(L.rateSnoozeMs(4), 90 * 86400000, 'beyond 3rd close stays 90d');
assert.equal(L.rateSnoozeMs(0), 7 * 86400000, 'no closes yet defaults to 7d');
assert.equal(L.normalizeRateState({}, NOW).dismissals, 0, 'dismissals defaults to 0');
assert.equal(L.normalizeRateState({ dismissals: '2' }, NOW).dismissals, 2, 'dismissals coerced to number');
assert.equal(L.normalizeRateState({ dismissals: -1 }, NOW).dismissals, 0, 'negative dismissals clamped to 0');
assert.equal(L.rateBannerEligible({ uses: 3, successes: 1, dismissals: 2, snoozeUntil: NOW - 1000 }, NOW), true, '2 closes: banner returns after snooze');
assert.equal(L.rateBannerEligible({ uses: 3, successes: 1, dismissals: 3, snoozeUntil: NOW - 1000 }, NOW), false, '3 closes: permanent hide');
assert.equal(L.rateBannerEligible({ uses: 3, successes: 1, dismissals: 3 }, NOW + 365 * 86400000), false, '3 closes: still hidden a year later');
assert.equal(L.rateBannerEligible({ uses: 3, successes: 1, dismissals: 4 }, NOW + 365 * 86400000), false, '4 closes: permanent hide');
const rateContentSrc = fs.readFileSync(path.join(root, 'content.js'), 'utf8');
assert.ok(rateContentSrc.includes('s.dismissals = (Number(s.dismissals) || 0) + 1'), 'close handler counts dismissals');
assert.ok(rateContentSrc.includes('s.snoozeUntil = Date.now() + L.rateSnoozeMs(s.dismissals)'), 'close handler uses escalating snooze');

// --- manifest sanity --------------------------------------------------------
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
assert.equal(manifest.manifest_version, 3);
assert.equal(manifest.background.service_worker, 'background.js');
assert.ok(manifest.content_scripts[0].world === 'MAIN', 'page-world runs in MAIN world');
assert.ok(manifest.content_scripts[1].js.includes('lib.js'));
assert.ok(fs.existsSync(path.join(root, 'background.js')));
assert.ok(fs.existsSync(path.join(root, 'content.js')));
assert.ok(fs.existsSync(path.join(root, 'page-world.js')));
for (const size of ['16', '32', '48', '128']) {
  assert.ok(fs.existsSync(path.join(root, 'icons', `icon${size}.png`)));
}

// --- T2735: cost copy uses the token rate (no 11 credits/hour in panel/i18n) ---
const contentSrc = fs.readFileSync(path.join(root, 'content.js'), 'utf8');
assert.ok(!contentSrc.includes('1시간 ≈ 11크레딧'), 'content.js cost copy uses token rate');
assert.ok(contentSrc.includes('비용 감각: 토큰 1K당 0.2크레딧'), 'content.js token-rate line present');
const i18nSrc = fs.readFileSync(path.join(root, 'i18n-data.js'), 'utf8');
assert.ok(!i18nSrc.includes('비용 감각: 1시간 ≈ 11크레딧'), 'i18n cost key uses token rate');
assert.ok(!i18nSrc.includes(': 19분 강연 338줄'), 'i18n measured-frag key replaced');
assert.ok(!i18nSrc.includes('1시간 ≈ 11크레딧'), 'no 11 credits/hour string in i18n values');
const helpSrc = fs.readFileSync(path.join(root, 'help.html'), 'utf8');
assert.ok(!helpSrc.includes('1시간 ≈ 11크레딧'), 'help.html has no 11 credits/hour string');
assert.ok(helpSrc.includes('토큰 1K당 0.2크레딧'), 'help.html token-rate wording present');

// --- T2933: en-US i18n has no leftover Korean nodes -------------------------
import vm from 'node:vm';
const i18nSandbox = { navigator: { language: 'en-US' }, NodeFilter: { SHOW_TEXT: 4 }, console };
vm.createContext(i18nSandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'i18n-data.js'), 'utf8'), i18nSandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'i18n.js'), 'utf8'), i18nSandbox);
const I18N = i18nSandbox.YTSubI18n;
assert.ok(I18N && I18N.lang === 'en', 'i18n picks en-US');
const HANGUL = /[\uac00-\ud7a3]/;
const t2933Samples = [
  'AI 자막', 'AI 자막 설정 열기', '자막 켜기', '자막 끄기', '번역 자막 숨기기', '번역 자막 다시 표시',
  '무한사용', '별점', '★ 도움됐다면 별점 한 번', '별점 남기기', '스토어에서 별점 남기기', '원본 언어 자동',
  '직접 입력 (OpenAI 호환 주소·모델·키)', 'LLM 목록', '내 프리셋', '선택 유지 (LLM 목록 없음)',
  'API 키를 입력하세요.', '주소와 기본 모델을 채웠습니다.', '주소를 채웠습니다. 모델을 입력하세요.',
  'API 키는 .env의 OPENAI_API_KEY 값.', 'OpenAI 선택됨 · Endpoint filled in. Enter your API key.',
  'LLM 목록을 불러오지 못했습니다. 저장된 주소·모델·키로 계속 사용할 수 있습니다.',
  '내 프리셋 “mine” 사용 중. 모델·키를 수정하고 저장하면 업데이트됩니다.',
  '원본 English → Korean · 자막 트랙 2개', '원본 English (auto-generated) → Korean · 자막 트랙 2개',
  '자막 트랙 2개 · 원본 언어를 선택하세요', '자막 트랙 정보가 없습니다. 유튜브 영상에서 확인됩니다.',
  '미번역 3줄 · 1묶음', '번역 완료 — 추가 크레딧 없음',
  '번역 중… 1/2묶음 · 남은 5줄', '번역 중… 1/2묶음 · 남은 5줄 · 3 lines already done',
  '번역 준비 중… 남은 4줄 · 2묶음', '번역 준비 중… 남은 4줄 · 2묶음 · 1 lines already done',
  '이미 3줄 완료', '실패 1묶음 (timeout)', '현재 위치 우선',
  '0.0초', '+0.1초', '현재 위치 +0.1s: 표시할 자막이 없습니다.', '현재 위치 +0.1s: “Hello”',
  '현재 싱크 0.0s · 자막 데이터를 불러오면 여기에 미리보기가 표시됩니다.',
  ' (자동 자막)', ' (자동 자막 포함)',
];
const t2933Left = t2933Samples.map((s) => I18N.translate(s)).filter((r) => HANGUL.test(r));
assert.deepEqual(t2933Left, [], 'en-US translate leaves Korean: ' + JSON.stringify(t2933Left));
assert.equal(I18N.translate('AI 자막'), 'AI subtitles');
assert.ok(!HANGUL.test(I18N.t('원본 언어 자동')), 'auto source label is translated');
assert.ok(I18N.translate('번역 준비 중… 남은 4줄 · 2묶음').includes('4 lines left'), 'empty trailing placeholders match templates');

// localizeDom handles text nodes + attributes through translate()
const fakeText = [{ nodeType: 3, nodeValue: '  별점  ' }, { nodeType: 3, nodeValue: 'AI 자막 설정 열기' }];
let idx = -1;
const fakeDoc = { createTreeWalker: () => ({ nextNode: () => fakeText[++idx] || null, get currentNode() { return fakeText[idx]; } }) };
const attrEl = { _a: { title: '번역 자막 숨기기', 'aria-label': '자막 끄기' }, getAttribute(k) { return this._a[k] || null; }, setAttribute(k, v) { this._a[k] = v; } };
const fakeRoot = { ownerDocument: fakeDoc, querySelectorAll: () => [attrEl] };
I18N.localizeDom(fakeRoot);
assert.equal(fakeText[0].nodeValue.trim(), 'Rating', 'text node translated');
assert.equal(fakeText[1].nodeValue, 'Open AI subtitle settings', 'template text node translated');
assert.equal(attrEl._a.title, 'Hide translated subtitles', 'title attr translated');
assert.equal(attrEl._a['aria-label'], 'Turn subtitles off', 'aria-label attr translated');

console.log('ALL LIB TESTS PASSED');
