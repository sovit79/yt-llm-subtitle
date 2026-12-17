# 내 LLM으로 유튜브 자막 번역

![내 LLM으로 유튜브 자막 번역 배너](docs/images/banner.png)

유튜브 영상의 **원본 자막**을 내가 직접 설정한 **OpenAI 호환 LLM**으로 번역해 영상 위에 오버레이로 띄우는 Chrome 확장(Manifest V3)입니다. 개발자 서버 없이, 사용자의 브라우저에서 사용자의 LLM API로 바로 요청합니다.

- **무료 · 오픈소스(MIT)** — 유료 플랜·개발자 서버·계정 가입 없음
- **내 키는 내 브라우저에만** — API 키와 번역 캐시는 `chrome.storage.local`에만 저장
- **Chrome 웹 스토어 심사 중** — 심사 전까지는 아래 GitHub Releases ZIP으로 설치
- **소개 글**: [유튜브 자막 번역, 내 LLM으로 바꾸는 크롬 확장 만들어봤다 (티스토리)](https://sovit79.tistory.com/245)

## 스크린샷

| 자막 표시 | 설정 패널 |
|---|---|
| ![원문+번역 자막](docs/images/screenshot-subtitles.jpg) | ![언어·스타일 설정](docs/images/screenshot-panel.jpg) |

![후원·문의 영역](docs/images/panel-donate.jpg)

## 주요 기능

- **원본 자막 자동 찾기**: 유튜브 기본 오디오 언어·ASR 트랙을 우선하고, 둘 다 없으면 영상 제목의 문자(한글·가나·한자 간체/번체 등)로 원본 언어 트랙을 찾습니다. 필요하면 원본 자막 언어를 직접 고르면 됩니다.
- **내 LLM으로 번역**: OpenAI Chat Completions 호환 API 주소·모델·키를 직접 입력합니다. Hermes LLM 카탈로그 기반 제공자 프리셋(34개)도 들어 있습니다. API 키는 내 브라우저 밖으로 나가지 않습니다.
- **번역 스타일 8종**: 기본, 귀엽게, 쌍남자(상남자), 반말, 존댓말, 재치, 초간결, 직접 입력.
- **표시 제어**: 원문+번역 / 번역만 / 원문만, 글자 크기, 아래에서 띄운 위치, 배경 농도, 싱크 조정(±5초, 0.1초 단위, 현재 위치 미리보기).
- **정밀 싱크**: 8~12초짜리 자막 블록을 문장·절 경계로 나눠 더 짧은 자막으로 표시합니다.
- **이어서 번역**: 현재 재생 위치부터 우선 번역하고, 중간에 꺼도 완료분을 저장해 이어서 번역합니다.
- **긴 영상 대응**: 묶음 단위 병렬 번역·진행률 표시, 12시간 이상 영상도 처리합니다.
- **후원·문의**: 패널·도움말 하단에서 SOL 주소 복사, 문의는 `sovit79@gmail.com`.

## 설치

### 방법 1 — GitHub Releases ZIP (지금 바로)

1. [Releases v1.8.3](https://github.com/sovit79/yt-llm-subtitle/releases/tag/v1.8.3)에서 `yt-llm-subtitle-1.8.3.zip`을 받습니다.
2. ZIP을 풀어 `manifest.json`이 있는 폴더를 만듭니다.
3. Chrome 주소창에 `chrome://extensions` → 오른쪽 위 **개발자 모드** 켜기 → **압축해제된 확장 프로그램을 로드** → 2의 폴더 선택.
4. 유튜브 영상에서 확장 아이콘을 누르고 LLM 주소·모델·API 키를 입력합니다.

> 확장을 새로고침하거나 업데이트한 뒤에는 이미 열려 있던 유튜브 탭도 **F5**로 새로고침해야 새 버전이 적용됩니다.

### 방법 2 — Chrome 웹 스토어

Chrome 웹 스토어에 제출해 **심사 중**입니다. 승인되면 스토어에서 바로 설치할 수 있고, 링크는 이 README와 릴리스에 추가합니다.

### 방법 3 — 소스에서 로드

```bash
git clone https://github.com/sovit79/yt-llm-subtitle.git
```

`chrome://extensions` → 개발자 모드 → **압축해제된 확장 프로그램을 로드** → 클론한 폴더 선택.

## 사용 방법

1. 유튜브 영상에서 확장 아이콘을 눌러 설정 패널을 엽니다. (영상 오른쪽 위 `AI 자막` 버튼으로도 열 수 있습니다.)
2. **LLM 선택**에서 프리셋을 고르거나 **직접 입력**으로 API 주소·모델·API 키를 넣습니다.
   - 예: OpenCode Go 공식 주소 `https://opencode.ai/inference/go/openai/v1`, 모델 `deepseek-v4.1-flash`
   - OpenAI 호환 Base URL이면 됩니다. 경로가 있는 주소는 뒤에 `/chat/completions`, 도메인만 넣으면 `/v1/chat/completions`가 붙습니다.
3. 원본 자막 언어(기본 자동), 번역 언어(기본 사용자 언어 자동), 번역 스타일, 표시 방식을 고릅니다.
4. **번역 다시 실행**을 누르면 현재 재생 위치부터 우선 번역해 화면에 보여 줍니다.
5. 새로고침 후에는 **자막 켜기**를 누르면 저장된 번역 캐시를 먼저 불러옵니다(LLM 재호출 없음).

## 개인정보

이 확장은 개발자 서버를 운영하지 않으며, 어떤 데이터도 개발자에게 전송하지 않습니다. API 키·설정·번역 캐시는 브라우저의 `chrome.storage.local`에만 저장되고, 자막 번역 요청은 사용자가 지정한 LLM API 주소로만 전송됩니다. 자세한 내용은 [PRIVACY.md](PRIVACY.md)를 확인하세요.

## 알려진 제한

- 유튜브에 원본 자막 트랙(자동 자막 포함)이 없는 영상과 라이브 스트림은 번역할 수 없습니다.
- 영상·트랙·언어·모델·스타일·API 주소가 바뀌면 새로 번역해야 합니다(캐시는 최대 12개 영상, 7일 지난 진행 기록은 자동 정리).
- LLM API 사용료는 사용자가 고른 제공자에게 별도로 부과됩니다.
- 긴 중국어·일본어 자막은 원본 블록이 7~9초로 길면 한 블록이 통째로 표시될 수 있습니다.
- 이 확장은 YouTube와 제휴하거나 Google의 승인을 받은 제품이 아닙니다.

## 개발·테스트

```bash
node tests/test_lib.mjs
node --check lib.js content.js background.js page-world.js help.js
```

- 소스: `manifest.json`, `background.js`, `content.js`, `lib.js`, `page-world.js`, `hermes-llms.json`, `help.html`, `help.js`, `icons/`
- `scripts/sync_hermes_llms.py` — Hermes LLM 카탈로그 갱신용(선택)
- `tests/` — 단위 테스트·모의 LLM 서버·CDP 검증 스크립트

## 변경 기록 요약

- **v1.8.3** — 패널·도움말 하단 후원/문의 영역(SOL 주소 복사, `sovit79@gmail.com`), 새로고침 후 `자막 켜기` 시 저장된 번역 캐시 복원 수정
- **v1.8.2** — 싱크 조정 시 자막 자동 켜짐 + 현재 위치 미리보기
- **v1.8.1** — 유튜브 스크립트 타임라인의 빈 자리표시자 행 때문에 자막 시간이 밀리던 문제 수정(캐시 스키마 v5)
- **v1.8.0** — 기본 오디오 언어가 없는 다국어 영상에서 원본 자막 트랙을 제목 문자로 찾도록 보강
- **v1.7.x** — `Failed to fetch` 재시도·오류 안내, 확장 업데이트 후 끊긴 탭 안내, 정밀 싱크
- **v1.4~1.6** — 번역 스타일 8종, 사용자 언어 자동, 독립 리뷰 반영

## 라이선스

MIT © 2026 sovit79

## ☕ 후원 (Solana)

SOL·USDC·USDT 모두 아래 하나의 주소(SPL 전용)로 보낼 수 있습니다. 다른 네트워크로 보내면 복구할 수 없으며, 다른 주소를 요구하는 메시지는 사기입니다.

```
7ezFFRe8fvEPPFySXcgUZoh9sHWN7De7gDCEVceVgDGm
```

가장 좋은 후원은 스토어 구매이고, 그다음이 코인입니다. 문의·수정 요청은 [sovit79@gmail.com](mailto:sovit79@gmail.com)으로 보내주세요. 이 확장은 YouTube와 제휴하거나 Google의 승인을 받은 제품이 아닙니다.
