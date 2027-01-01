# 내 LLM으로 유튜브 자막 번역 (Chrome 확장, Manifest V3)

유튜브 영상의 **원본 언어 자막/스크립트**를 읽어, 사용자가 지정한 **OpenAI 호환 LLM**으로 번역한 뒤 영상 위에 자체 자막으로 입히는 크롬 확장입니다.

## 설치 (Chrome 웹 스토어)

[**Chrome 웹 스토어에서 설치하기 →**](https://chromewebstore.google.com/detail/lcnnjnpklglmiialealiahhmibmnjadf?utm_source=github&utm_medium=readme&utm_campaign=yt-llm-subtitle&utm_content=readme_install_cta) — Manifest V3, 설치 후 유튜브 영상을 일시정지하면 오른쪽 위에 **AI 자막** 버튼이 뜹니다(툴바 확장 아이콘도 동일).
내 LLM 키가 있으면 **무료**(OpenAI 호환 주소·모델·키 입력), 없으면 [₩1,000으로 약 100시간 크레딧 충전](https://yt-llm-subtitle-proxy.sovit79.workers.dev/buy?utm_source=github&utm_medium=readme&utm_campaign=yt-llm-subtitle&utm_content=readme_install_credit) 후 라이선스 키(`ytk_…`)를 붙여넣습니다.
⚠️ 유튜브에 자막/스크립트가 **없는** 영상은 번역할 수 없습니다 → [제한 사항](#제한-사항)

![유튜브 영상 위에 번역 자막이 표시되는 화면](docs/images/screenshot-subtitles.jpg)
![AI 자막 설정 패널](docs/images/screenshot-panel.jpg)

## 기능

- **가격·충전**: 내 LLM 키가 있으면 무료, 없으면 [₩1,000으로 약 100시간 충전](https://yt-llm-subtitle-proxy.sovit79.workers.dev/buy?utm_source=github&utm_medium=readme&utm_campaign=yt-llm-subtitle&utm_content=readme_top_cta) (PayApp·PayPal) · [Chrome 웹 스토어](https://chromewebstore.google.com/detail/lcnnjnpklglmiialealiahhmibmnjadf) · [가격 안내](https://sovit79.github.io/yt-llm-subtitle/?utm_source=github&utm_medium=readme&utm_campaign=yt-llm-subtitle&utm_content=readme_top_landing)
- **스토어 공유 바 · 오류 닫기 (v1.10.0)**: 설정 패널 맨 위에 「Chrome 웹 스토어에서 받기」 카드를 추가했습니다. 스토어 주소가 표시되고 **링크 복사**(스토어 링크를 클립보드에 복사)와 **스토어 열기 →**(새 탭으로 이동) 버튼이 있습니다. 영상 상단에 뜨는 빨간 오류 알약(번역 오류 · …)에 ✕ 닫기 버튼이 생겨 바로 치울 수 있고, 같은 오류가 다시 반복돼도 닫은 상태가 유지됩니다(새 번역을 시작하면 다시 표시). 새 문자열 4개를 46개 언어로 번역해 추가했습니다(키 200개 × 46개 언어).
- **원문 문장 경계 스냅 (v1.9.6)**: 문장 하나씩 표시할 때 시간 경계를 번역문이 아니라 **원문 문장 비례**로 나눕니다. 중국어처럼 문장부호 없이 공백으로만 구분되는 원문은 구 단위로 나누고, 구두점이 없는 번역문도 그 개에 맞춰 자른 뒤 원문 길이에 맞춰 배치합니다(예: “刚满十九 空地凭空钻出个大活人 毫无征兆” 행에서 211.8초/216.7초에 문장이 정확히 바뀜). 기존 번역 캐시는 그대로 재사용됩니다.
- **46개 언어 UI (v1.9.2)**: 브라우저/OS 언어를 자동 감지해 패널·도움말·매니페스트 이름·상태 메시지를 46개 언어(한국어, English, 日本語, 中文, Español, Français, Deutsch, Português, Русский, العربية, हिन्दी, Tiếng Việt, ไทย, Türkçe, …)로 표시합니다. 번역 대상 언어도 약 100개로 확대(언어 이름은 사용자 언어로 표시).
- **비용 미리보기·잔액 (v1.9.2)**: 크레딧 모드에서 영상을 열면 패널에 “예상 비용: 약 N크레딧 (미번역 N줄 · N묶음)”이 먼저 표시되고, 번역 중/완료 후 “잔액 N크레딧”이 갱신됩니다.
- **도움말 페이지 46개 언어 (v1.9.4)**: help.html 본문·크레딧 안내·후원 섹션·복사 버튼 피드백까지 46개 언어로 번역됩니다(180키).
- **자막 더 넓게·더 짧게 (v1.9.5)**: 자막 조정에 **자막 최대 너비** 슬라이더를 추가했습니다(0 = 영상 폭에 맞춤, 5~100% = 브라우저 창 폭 기준). 세로 영상처럼 좁은 영상에서 자막을 영상 프레임 밖 화면 폭까지 넓혀 표시하며, 영상 가운데 정렬을 유지하고 화면 밖으로 넘치지 않게 자동으로 제한합니다(설정 패널이 열려 있으면 패널 왼쪽 경계 앞에서 멈춤). 정밀 싱크 분할은 목표를 4.8초·최소 42자에서 **약 3초·16~48자**로 줄여 한 줄이 더 짧고 빨리 바뀝니다(캐시 스키마 `v6` — 이전의 긴 분할 캐시와 섞이지 않으며, 새 분할로 번역하려면 “번역 다시 실행”이 필요합니다). 또한 번역문 한 줄에 문장이 여러 개 들어 있으면 **문장 하나씩 차례로 표시**합니다(원문+번역 모드에서는 원문도 같은 비율로 문장별로 잘라 짝을 맞춤; 다시 번역하지 않고 저장된 캐시에도 적용). 문장이 길면 **한 줄 최대 글자 수**(16~80자, 기본 48) 슬라이더로 표시 단위를 조절합니다 — 공백·문장부호·조사/어미 경계에서만 자르고 글자 수로 중간을 뚝 자르지 않습니다(한국어는 조사/어미 뒤에서 끊고, 공백 없는 중국어는 문장·구두점 경계에서 끊음). 설정 패널 하단(버튼 아래)과 도움말 페이지 하단에 현재 버전(`v1.9.5`)을 표시합니다. **크레딧 서버 간편 모드**: LLM 선택에서 「AI 자막 크레딧 서버 (라이선스 키)」를 고르면 API 주소·모델 입력칸과 프리셋 저장 버튼을 숨기고, 섹션 제목이 「번역 이용 방법」/「이용 방법」으로 바뀌며 ① 충전 페이지에서 결제 ② 라이선스 키(ytk_…) 붙여넣기 ③ 번역 다시 실행 3단계 안내와 큰 주황색 충전 버튼만 보입니다. 입력칸 이름도 「라이선스 키」로 바뀌고, 키가 비었거나 ytk_로 시작하지 않으면 실행 시 친절한 경고를 띄웁니다.
- **Compute Cheap 프로바이더 (v1.9.3)**: LLM 목록에 Compute Cheap(`https://inference.compute.cheap/v1`, `deepseek-v4.1-flash-1214-uncensored`)이 추가되어 본인 API 키로 바로 쓸 수 있습니다. 크레딧 서버도 17개 모델을 허용합니다.
- **Chrome 웹 스토어**: https://chromewebstore.google.com/detail/lcnnjnpklglmiialealiahhmibmnjadf
- **크레딧 충전으로 API 키 없이 쓰기 (v1.9.0~)**: 내 LLM 키가 없어도 **PayApp(원화)** 또는 **PayPal(USD, 해외 등록 계정 전용)** 로 크레딧을 충전해 번역할 수 있습니다. **사용한 토큰 1K당 0.2크레딧(요청당 최소 1크레딧)** — 12시간 드라마 ≈ 130크레딧, **₩1,000 ≈ 100시간 · ₩3,000(3,200크레딧) ≈ 300시간**.
  - 패널 아래 “⚡ 내 API 키 없이 쓰기 — 크레딧 충전” 카드의 링크 → `https://yt-llm-subtitle-proxy.sovit79.workers.dev/buy`
  - 충전 페이지에서 결제가 확인되면 `ytk_…` 라이선스 키가 발급됩니다. 패널의 **LLM 선택**에서 **AI 자막 크레딧 서버 (라이선스 키)** 를 고르고 API 키 칸에 이 키를 붙여넣으면 됩니다.
  - 크레딧은 사용한 토큰 1K당 0.2크레딧 차감(요청당 최소 1크레딧, 1크레딧 ≈ 1원). 부족하면 HTTP 402와 충전 안내가 표시됩니다. 패널에 **예상 비용**과 **잔액**이 표시되고, 잔액은 충전 페이지에서 키로 확인합니다.
  - 서버(Cloudflare Worker `yt-llm-subtitle-proxy`)는 라이선스 키를 해시로만 저장하고, 상위 LLM 키는 Worker 시크릿에만 둡니다.
- **내 LLM 연결**: API 주소(Base URL), 모델 이름, API 키를 직접 입력
  - 예: `https://api.openai.com/v1`, `http://127.0.0.1:8788/v1`
  - `.../v1`에서 끝나면 `/chat/completions`를 자동으로 붙입니다. 경로가 있는 주소(`.../v1beta/openai`, `.../api/paas/v4`, `.../api/gateway`)는 그 경로 뒤에 `/chat/completions`만 붙이고, 도메인만 넣으면 `/v1/chat/completions`를 붙입니다. 전체 경로를 넣어도 됩니다.
- **LLM 선택**: 패널의 “LLM 선택” 드롭다운에 Hermes LLM setup에 나오는 프로바이더 목록이 그대로 표시됩니다(현재 36개: 크레딧 서버 1 + BYOK 35).
  - 맨 위에 OpenCode Zen, OpenCode Go가 각각 별도 항목으로 있고, DeepSeek, Alibaba Token Plan (Qwen), Alibaba Token Plan CN, Nous Portal, OpenAI API, OpenRouter, Fireworks AI, NovitaAI, Qwen Cloud, Z.AI / GLM, Kimi / Moonshot, xAI, Google Gemini, NVIDIA NIM, Vercel AI Gateway, Kilo Code, Hugging Face, Ollama Cloud 등이 이어집니다. (Anthropic·Bedrock·Vertex처럼 OpenAI Chat Completions 형식이 아닌 것과 OAuth 전용은 제외)
  - 고르면 그 프로바이더의 API 주소와 Hermes 기본 모델이 자동으로 채워지고, 모델 입력칸에는 해당 엔드포인트의 `/models` 목록이 datalist로 제안됩니다. API 키는 `.env`에 있는 값을 입력하면 되고, 패널 힌트에 필요한 변수 이름(예: `OPENCODE_GO_API_KEY`, `OPENCODE_ZEN_API_KEY`)이 표시됩니다.
  - 목록은 `python3 scripts/sync_hermes_llms.py`로 Hermes 설정에서 다시 생성합니다. 프로바이더를 추가한 뒤 실행하고 확장을 새로고침하면 됩니다. (키는 JSON에 기록하지 않음)
  - 프로바이더별로 입력한 주소·모델·키는 기억되어, 다른 LLM을 골랐다가 돌아오면 복원됩니다.
- **내 LLM 프리셋 추가/삭제**: 직접 입력한 주소·모델·키를 “＋ 현재 설정을 내 LLM으로 저장”으로 프리셋에 추가할 수 있습니다. 드롭다운의 “내 프리셋”에서 선택·수정 저장·삭제가 됩니다. 기존처럼 직접 입력(커스텀)도 그대로 지원합니다.
- **언어 선택**: 원본 자막 언어(자동/직접)와 번역 언어. 번역 언어 기본값은 **사용자 언어 자동**이며 브라우저/OS 언어를 따라갑니다(ko-KR→한국어, en-US→영어, zh-TW→중국어 번체, zh-CN→중국어 간체, 미지원 언어→영어). 이전 버전의 기본값 `ko`는 `langAutoMigratedV2` 마이그레이션으로 한 번 자동 전환됩니다. 107개 언어를 직접 고를 수도 있습니다.
- **번역 스타일**: 기본(자연스러운 자막), 귀엽게(애교·발랄), 쌍남자(상남자·터프), 반말·친근하게, 존댓말·격식 있게, 재치·밈 말투, 핵심만 초간결하게, 직접 입력(커스텀 지시문) 중 선택. 스타일은 번역 언어에 맞게 자연스럽게 적용되도록 프롬프트에 들어가며, 캐시 키에도 포함됩니다. 스타일을 바꾸면 “번역 다시 실행”을 눌러 새 스타일로 번역합니다.
- **정밀 싱크 (v1.7.0)**: 유튜브 스크립트 패널의 한 행은 여러 문장을 묶은 8~12초짜리 블록이라, 그대로 번역하면 한 문단이 오래 떠서 체감 위치가 어긋납니다. 기본 켜짐인 “정밀 싱크”는 이 행을 문장·절/단어 경계로 나눈 뒤 원래 행의 `[시작, 끝]` 시간을 글자 수 비례로 배분해 2~3초 단위의 짧은 자막으로 표시합니다(v1.9.5부터 목표 약 3초·16~48자 — 예: TED 163행 → 338큐, 평균 3.26초·중앙값 3.11초). 끄면 원본 묶음 그대로 표시합니다. 미세한 상수 오차는 “싱크 조정” 슬라이더(±5초, 0.1초 단위)로 맞춥니다.
- **네트워크 오류 대응 (v1.7.1)**: `Failed to fetch` 같은 일시적 네트워크 오류는 백그라운드 2회 + 청크당 최대 3회(총 6회, 백오프) 재시도합니다. API 키에 섞여 들어간 `Bearer ` 접두어·따옴표·줄바꿈/제로폭 문자를 정리하고, 쿼리스트링이 있는 API 주소(Azure 등)도 경로를 망가뜨리지 않습니다. 오류 시 “LLM 서버에 연결하지 못했습니다 (호스트): Failed to fetch … 인터넷 연결·VPN/방화벽·광고 차단 확장 확인”처럼 원인을 구체적으로 표시합니다.
- **확장 업데이트 후 새로고침 안내 (v1.7.2)**: 확장을 새로고침(↻)하거나 업데이트하면 이미 열려 있던 유튜브 탭의 이전 콘텐츠 스크립트는 확장 연결이 끊긴 상태가 됩니다. 이때 예전에는 `Cannot read properties of undefined (reading 'sendMessage')` 원시 오류가 났는데, 이제는 “확장 연결이 끊겼습니다. 유튜브 페이지를 새로고침(F5)한 뒤 다시 시도하세요.”라고 명확히 안내하고 불필요한 재시도 없이 멈춥니다. **확장 새로고침 후에는 유튜브 탭도 꼭 새로고침(F5)** 하세요.
- **중국어 원본 자막이 번역 대신 그대로 표시되던 문제 수정 (v1.8.4)**: 번역 언어가 한국어 같은 다른 언어인데도, 원본 트랙이 중국어(간체/번체)면 같은 언어로 잘못 판정해 원문을 그대로 보여 주고 그 원문을 번역 캐시로 저장하던 버그를 고쳤습니다. `sameLanguage('zh', 'ko')`가 true를 반환하던 조건(`||` → `&&`)을 수정하고, 중국어 트랙 × 비중국어 타깃 24조합 회귀 테스트를 추가했습니다. 이전에 잘못 저장된 원문 캐시는 삭제 후 “번역 다시 실행”을 눌러야 새로 번역됩니다.
- **후원·문의 영역 추가 (v1.8.3)**: 설정 패널과 도움말 하단에 SOL 주소(`7ezFFRe8fvEPPFySXcgUZoh9sHWN7De7gDCEVceVgDGm`)와 **복사 버튼**, “이 확장은 무료입니다. 후원해 주시면 큰 힘이 됩니다. 문의·수정 요청은 sovit79@gmail.com으로 보내주시면 반영해 드리겠습니다.” 안내를 넣었습니다.
- **새로고침 후 저장된 번역 복원 수정 (v1.8.3)**: 새로고침 뒤에는 메모리에 있던 번역이 비워져 있어서 `자막 켜기`를 눌러도 캐시를 불러오지 않고 “번역 다시 실행을 누르세요” 상태로 끝나던 문제를 수정했습니다. 이제 자막이 꺼진 상태에서 `자막 켜기`를 누르면 저장된 번역 캐시를 먼저 불러오고(LLM 재호출 없음), 캐시가 없을 때만 번역을 시작합니다.
- **싱크 조정이 안 보이던 문제 수정 (v1.8.2)**: 자막 표시가 꺼진 상태에서 싱크 슬라이더를 움직여도 화면에 아무 변화가 없어 고장처럼 보이던 문제를 수정했습니다. 이제 싱크를 조정하면 자막 표시가 자동으로 켜지고, 패널에 `현재 위치 +1.5초: “…”`처럼 적용된 오프셋과 그 시각에 표시될 자막 미리보기가 즉시 갱신됩니다(+는 더 늦게, −는 더 빨리).
- **자막 타임라인 정렬 수정 (v1.8.1)**: `get_panel` 응답은 타임라인 행 수와 `timedSyncDataList` 항목 수가 1:1인데, 텍스트가 빈 자리표시자 행을 먼저 버리고 개수 차이를 오프셋으로 보정하던 탓에 모든 자막 시간이 수십 행씩 밀렸습니다(예: 첫 자막이 실제 2.6초인데 398.7초로 표시, 6시간 27분 위치에서 몇 분 전 장면 대사가 번역돼 표시). 이제 텍스트 없는 행도 타임라인 슬롯을 소비한 뒤 건너뛰어 각 행이 자기 시각을 정확히 받습니다. 캐시 스키마를 `v5`로 올려 기존의 밀린 번역 캐시·진행분은 재사용하지 않습니다.
- **원본 트랙 자동 선택 보강 (v1.8.0)**: YouTube가 `defaultAudioLanguage`를 주지 않고 ASR 트랙도 없는 다국어 자막 영상에서는 `captionTracks` 순서가 브라우저 언어에 따라 임의로 바뀌어(한국어 로케일에서 말레이어 트랙이 첫 번째 등) 자동 선택이 엉뚱한 번역 트랙을 고를 수 있었습니다. 이제는 그런 경우 영상 제목의 문자(한글·가나·한자 간체/번체·키릴 등)와 언어 힌트로 원본 언어 트랙을 찾고, 그래도 못 찾을 때만 첫 트랙으로 폴백합니다. 패널의 `원본 중국어(번체) → 한국어 · 자막 트랙 N개` 표시로 선택된 원본을 확인할 수 있고, 원하면 원본 자막 언어를 직접 고정할 수도 있습니다.
- **자막 조정**
  - 표시 방식: 원문+번역 / 번역만 / 원문만
  - 글자 크기(14–56px), 자막 최대 너비(0=영상 폭, 5~100%=화면 폭), 아래에서 띄운 위치(0–60%), 배경 농도(0–100%), 싱크 조정(±5초)
- **유튜브 화면 아이콘**: 영상 오른쪽 위 **AI 자막** 버튼 → 설정 패널 열기/닫기. 툴바 확장 아이콘 클릭으로도 같은 패널을 토글합니다.
  - **재생 중에는 두 버튼(AI 자막 / 자막 끄기)이 숨겨지고, 영상이 일시정지됐을 때만 나타납니다.**
  - 옆의 **자막 끄기/켜기** 버튼과 패널의 “자막 표시” 체크박스로 번역 자막 오버레이를 끌 수 있습니다(설정에 저장).
- **자동 실행**: 영상을 열면 자동 번역(옵션). 영상 이동 시 자동으로 새 자막을 번역합니다. 광고 재생 중에는 자막을 숨깁니다.
- **캐시**: 영상·원본 언어·번역 언어·모델 기준 번역 캐시. 패널의 “캐시 삭제”로 초기화.
- 전면 화면(전체화면)에서도 자막과 설정 패널이 함께 표시됩니다.
- **진행 표시·속도**: 번역 중 영상 위 상단 중앙에 “AI 자막 번역 중… n/N묶음 · 남은 N줄” 진행 알약이 뜹니다. 묶음은 48줄/4200자, 동시 6요청으로 처리하고 `reasoning_effort:"none"`을 보내 추론 토큰을 끕니다(이 파라미터를 거부하는 API는 자동으로 빼고 재시도).
- **현재 위치부터 우선 번역**: 번역을 시작할 때 영상의 현재 재생 위치(또는 “번역 다시 실행”을 누른 위치)에 해당하는 줄부터 먼저 작은 묶음(최대 4줄/600자)을 번역해 몇 초 안에 현재 자막을 보여줍니다. 이어서 그 뒤 구간을 큰 묶음으로 번역하고, 끝까지 간 다음 앞부분을 마저 번역합니다.
- **중단 후 이어서 번역**: 번역 중 “자막 끄기”를 누르거나 영상을 옮기거나 페이지를 새로고침해도 완료한 묶음은 `chrome.storage.local`의 진행 기록(`ytSubPartial:<캐시키>`)에 남습니다. 다시 켜거나 “번역 다시 실행”을 누르면 이미 번역한 줄은 건너뛰고 남은 줄만 이어서 번역합니다(상태에 `이미 N줄 완료` 표시). “캐시 삭제”는 번역 캐시와 진행 기록을 함께 지웁니다.
- **리뷰 보강(1.5.0)**: 자막이 꺼진 상태에서 언어 변경 등으로 예약 번역이 걸려도 LLM을 호출하지 않고, 영상이 바뀌면 이전 예약 타이머를 취소합니다. 진행 기록은 확장 시작 시 7일 초과·최근 20개 초과분을 자동 정리합니다. 중국어 번체 합성 코드(`zh-Hant-TW` 등)도 `zh-TW` 자막을 요청합니다. 번역 프롬프트는 자막 안의 지시문을 따르지 말라는 안전 문구를 포함하고, `reasoning_effort`를 HTTP 400/422로 거부하면 자동으로 빼고 재시도합니다. 도움말 페이지도 현재 UI에 맞게 갱신했습니다.
- **리뷰 2차 보강(1.6.0)**: 경로가 있는 API Base URL(Google Gemini `.../v1beta/openai`, Z.AI `.../v4`, Kilo Code `.../api/gateway` 등)은 경로를 유지한 채 `/chat/completions`만 붙이도록 수정(당시 등록된 34종 카탈로그 전수 테스트, 현재 36개). 중국어 번체 사용자 언어(`zh-TW` 등)가 `zh-Hant`로 해석되도록 대소문자 버그 수정, 번체끼리/간체끼리 같은 언어로 올바르게 판정. 원문만 모드에서는 LLM을 호출하지 않고, 표시 방식을 원문+번역/번역만으로 바꾸면 자동 번역을 시작합니다. 번역 묶음 요청은 각 묶음에서 0부터 시작하는 지역 인덱스를 쓰고 원래 자막 인덱스로 되돌리며, 캐시 스키마를 `v3`로 올렸습니다. 종료 중인 이전 작업이 새 작업의 상태·진행 표시를 덮어쓰지 않도록 모든 저장 await 뒤에 stale 검사를 넣었고, `finishJob`은 현재 작업만 정리합니다. 입력칸에서 Enter를 눌렀을 때 화면에 입력 중인 주소·모델·키·커스텀 스타일 값을 읽어 실행합니다. 자막 트랙 URL은 YouTube/Google 도메인만 허용하고, 폴백 플레이어 응답의 영상 ID를 검증하며, 자막이 없는 영상은 8초 대기 대신 빠르게 안내합니다. LLM 카탈로그 로드 실패 시 선택한 프로바이더를 `custom`으로 덮어쓰지 않고 유지합니다.
- 번역이 아직 없는 줄은 원문을 번역문 자리에 복제하지 않습니다. “원문+번역” 모드에서는 원문만 먼저 보이고 번역이 도착한 묶음부터 번역문이 붙으며, “번역만” 모드에서는 번역이 준비될 때까지 숨깁니다.
- HTTP 402(잔액/크레딧 부족)는 재시도 없이 바로 멈추고 “API 잔액/크레딧 부족” 메시지를 표시합니다.
- 번역은 긴 문장 덩어리로 묶어 병렬 요청하고, 타임코드는 원본 타임라인을 그대로 유지합니다.

## ☕ 후원 (Solana)

```
7ezFFRe8fvEPPFySXcgUZoh9sHWN7De7gDCEVceVgDGm
```

SOL·USDC·USDT 모두 이 주소 하나로 받는다 (SPL 네트워크). **SPL 외 네트워크로 보내면 회수 불가**이며, 이 주소와 다른 주소를 요구하는 사람은 전부 사기다. 유료 앱은 스토어 구매가 가장 좋은 후원, 코인은 그 다음이다.

## 개발자용 설치 (압축해제된 확장 로드)

스토어 설치가 아닌 직접 빌드로 쓸 때만:

1. Chrome에서 `chrome://extensions` 열기
2. 오른쪽 위 **개발자 모드** 켜기
3. 왼쪽 위 **압축해제된 확장 프로그램 로드** 클릭
4. 이 저장소를 받은 폴더(`manifest.json`이 있는 폴더) 선택

> `manifest.json`, `background.js`, `content.js`, `page-world.js`, `lib.js`, `icons/` 가 들어 있는 폴더입니다. `tests/`와 `README.md`는 실행에 필요 없습니다.

## 사용

1. 유튜브 영상(watch / shorts / live)을 엽니다.
2. 영상 오른쪽 위 **AI 자막** 버튼(또는 툴바의 확장 아이콘)을 눌러 설정 패널을 엽니다.
3. **API 주소**, **모델**, **API 키**를 입력합니다.
   - 예: 주소 `http://127.0.0.1:8788/v1`, 모델 `원하는 모델 ID`, 키 `...`
4. 원본 자막 언어(기본: 자동)와 번역 언어(기본: 사용자 언어 자동)를 고릅니다.
5. **번역 다시 실행**을 누릅니다. 하단 상태줄에 진행 상황이 표시됩니다.
6. 슬라이더로 글자 크기·위치·배경·싱크를 바로 조정합니다. 설정은 자동 저장됩니다.

모델/프롬프트 중 프롬프트는 `lib.js`의 `buildMessages()`에 고정되어 있습니다. 다른 스타일을 원하면 그 함수를 수정하세요.

## API 주소 규칙

`lib.js`의 `buildEndpoint()`가 처리합니다.

| 입력 | 실제 요청 |
|---|---|
| `https://api.openai.com/v1` | `https://api.openai.com/v1/chat/completions` |
| `https://api.openai.com/v1/` | `https://api.openai.com/v1/chat/completions` |
| `https://api.openai.com` | `https://api.openai.com/v1/chat/completions` |
| `https://opencode.ai/inference/go/openai/v1` | `https://opencode.ai/inference/go/openai/v1/chat/completions` |
| `https://generativelanguage.googleapis.com/v1beta/openai` | `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions` |
| `https://api.z.ai/api/paas/v4` | `https://api.z.ai/api/paas/v4/chat/completions` |
| `https://api.kilo.ai/api/gateway` | `https://api.kilo.ai/api/gateway/chat/completions` |
| `http://127.0.0.1:8788` | `http://127.0.0.1:8788/v1/chat/completions` |
| `https://host/v1/chat/completions` | 그대로 |

요청은 OpenAI Chat Completions 형식(`model`, `messages`, `stream:false`)이고, 응답은 `choices[0].message.content`(또는 `choices[0].text`)에서 읽습니다.
OpenCode Go 공식 문서(`https://opencode.ai/docs/console/go/`)의 OpenAI 호환 base는 `https://opencode.ai/inference/go/openai/v1`이며, 모델 목록은 `https://opencode.ai/inference/go/v1/models`(또는 `/inference/go/openai/v1/models`)에서 확인됩니다. Hermes 소스의 레지스트리에는 레거시 경로(`https://opencode.ai/zen/go/v1`)가 남아 있지만 동기화 스크립트는 공식 주소를 사용합니다. 36개(크레딧 서버 1 + BYOK 35) 중 OpenCode Zen·OpenCode Go·DeepSeek·Alibaba Token Plan·Nous Portal은 실제 키/공개 엔드포인트로 확인했고, 나머지 키 없는 프로바이더는 Hermes 레지스트리의 주소·환경변수명과 대조만 한 상태입니다.

저장(설정·프리셋·자막 숨김 상태)은 모두 입력 즉시 `chrome.storage.local`에 저장되고, 영상 이동·새로고침·브라우저 재시작 후에도 유지됩니다. 번역 결과 캐시는 최대 12개 영상까지 보관합니다.
Hermes LLM 목록은 `scripts/sync_hermes_llms.py`가 Hermes의 프로바이더 목록(`auth.py`의 레지스트리·`providers.py`의 오버레이·`models_catalog_static.py`)과 `credential_pool`·`.env`를 읽어 `hermes-llms.json`을 생성합니다(키 값은 기록하지 않음). 모델 목록 갱신은 각 엔드포인트 `/models`를 조회합니다.
API 키는 이 브라우저의 확장 저장소에만 보관됩니다.

## 작동 방식 (2026년 YouTube 기준)

- **원본 자막 소스**: 2026년 현재 YouTube `api/timedtext?...` URL은 로그아웃 세션에서 HTTP 200에 **본문 0바이트**를 반환합니다. 이 확장은 유튜브 “스크립트 표시” 패널이 쓰는 내부 엔드포인트 `POST /youtubei/v1/get_panel`을 사용합니다.
  - `panelId: "PAmodern_transcript_view"`, `params`: 영상 ID가 들어간 짧은 protobuf(base64url)
  - `context.client.hl`을 원본 언어로 바꿔 요청하면 그 언어의 스크립트가 반환됩니다(예: `en` → 원문 영어, `ko` → 한국어).
  - 타임코드는 응답의 `frameworkUpdates.entityBatchUpdate.mutations[].payload.timedMarkersListSyncEntity.timedListData.sections[].timedSyncDataList[]`(`videoTimeMs`, `endTimeMs`)와 각 섹션의 행(row)을 매핑해 복원합니다.
  - 구버전 timedtext(json3/xml) 파서는 폴백으로 남아 있습니다.
- **원본 언어 자동 선택**: `videoDetails.defaultAudioLanguage` → ASR 트랙의 언어(말하는 언어) → 첫 트랙 순서.
- **번역**: 14줄/1000자 단위 묶음으로 잘라 `system` 프롬프트 + JSON 배열 입력을 서비스 워커로 보내고, 응답 JSON의 `i`/`t`를 원래 인덱스에 매핑합니다. 실패한 묶음은 1회 재시도하며, 인증/설정 오류는 즉시 상태줄에 표시합니다.
- **자막 렌더링**: Shadow DOM 호스트를 영상 `video`의 화면 좌표에 `position: fixed`로 맞춰(전체화면에서는 fullscreenElement 안으로 이동) `requestAnimationFrame`으로 `video.currentTime`과 큐를 동기화합니다. 광고(`#movie_player.ad-showing`) 중에는 숨깁니다.
- **UI 격리**: 설정 패널과 자막은 Shadow DOM이라 유튜브 CSS와 충돌하지 않습니다. 패널/버튼에서 발생한 클릭·키보드 이벤트는 호스트에서 `stopPropagation`해 유튜브 단축키(스페이스 일시정지 등)가 함께 동작하지 않게 했습니다.

## 제한 사항

- 유튜브에 자막/스크립트가 전혀 없는 영상(일부 라이브 스트림 포함)은 번역할 수 없습니다.
- `get_panel`이 반환하는 스크립트 언어는 `hl`에 따라 달라집니다. 영상에 해당 언어 자막이 없으면 빈 결과가 나오고 상태줄에 오류가 표시됩니다.
- 자동 번역 결과의 문장 분할은 유튜브 “스크립트” 행 단위(문장 단위)이며, 촘촘한 자막 줄 단위가 아닙니다.
- 자막은 원본 타임라인을 그대로 사용합니다. 방송 자체의 발화 시점과의 오차는 “싱크 조정” 슬라이더로 보정하세요.
- 유튜브 UI/내부 API가 바뀌면 `fetchCuesViaPanel()`(content.js)과 `parseTranscriptPanel()`(lib.js)을 수정해야 합니다.
- 확장이 임의의 LLM 주소로 요청할 수 있도록 `http://*/*`, `https://*/*` 호스트 권한을 요청합니다. API 키는 `chrome.storage.local`에만 저장되며 외부로 전송되지 않습니다.

## 파일 구조

```
manifest.json        MV3 정의 (content scripts: MAIN 월드 page-world + 격리 월드 content)
lib.js               순수 로직 (엔드포인트, 자막 파싱, 스크립트 파싱, 청크, LLM 응답 파싱)
page-world.js        유튜브 MAIN 월드에서 플레이어 응답/캡션 트랙/InnerTube 컨텍스트를 읽어 전달
content.js           UI(패널/자막/버튼), 스크립트 요청, 번역 오케스트레이션, 렌더링, 캐시
background.js        서비스 워커: OpenAI 호환 요청 프록시(AbortController 취소), 툴바 아이콘 토글
help.html            유튜브 밖에서 툴바 아이콘을 눌렀을 때 열리는 사용 안내
icons/               확장 아이콘 (16/32/48/128 PNG)
tests/test_lib.mjs   lib.js 단위 테스트 (node)
tests/mock_llm.py    OpenAI 호환 모의 서버 (로컬 검증용)
tests/yt_cdp.mjs     헤드리스 테스트 브라우저용 CDP 유틸
```

## 테스트

```bash
cd C:\Users\sovit\src\yt-llm-subtitle
node tests/test_lib.mjs
node --check lib.js && node --check content.js && node --check background.js && node --check page-world.js
```

로컬 모의 LLM 서버로 실제 번역 파이프라인 검증:

```bash
python tests/mock_llm.py 9345
# 테스트 프로필로 ego 헤드리스 실행
"C:\Program Files\Citro Labs\ego lite\Application\ego.exe" --headless=new --disable-gpu --mute-audio ^
  --user-data-dir=C:/Users/sovit/AppData/Local/Temp/yt-ext-profile ^
  --load-extension=C:/Users/sovit/src/yt-llm-subtitle --remote-debugging-port=9335 about:blank
node tests/yt_cdp.mjs open "https://www.youtube.com/watch?v=iG9CE55wbtY"
# 확장 설정(주소 http://127.0.0.1:9345/v1, 모델 mock-model, 키 test-key) 후 영상에서 자동 번역 확인
```

검증된 사항(2026-12-17): v1.8.3 (후원 영역·캐시 복원): 모의 LLM E2E — TED 338줄 번역 후 `ytSubCache`에 `v5|iG9CE55wbtY|.en||ko|...|ps1` 키로 338/338줄 저장 확인; 설정을 `autoRun:false, enabled:false`로 바꾸고 유튜브 페이지를 새로고침한 뒤 `자막 켜기` 클릭 → 상태 `저장된 번역을 불러오는 중…` 후 `캐시에서 불러왔습니다 · 자막 338줄`, `enabled:true`, LLM 재호출 없음 확인(기존에는 `자막을 켰습니다. “번역 다시 실행”을 누르세요.`로 끝나 캐시가 안 보였음). 설정 패널·도움말 하단 후원 카드에 SOL 주소·복사 버튼·이메일·무료/후원/수정 요청 문구 표시 확인, 도움말 복사 버튼 클릭 시 `복사됨!`, 패널 카드는 하단까지 스크롤해 레이아웃·주소 줄바꿈·버튼 확인. v1.8.2 (싱크 조정 피드백): 모의 LLM E2E에서 TED 338줄 번역 후 자막 표시를 끈 상태(`enabled:false`)로 싱크 슬라이더를 +1.5초로 이동 → 자막 표시 자동 켜짐(`enabled:true`, 상태 `자막 표시를 켰습니다 · 자막 338줄`), 라벨 `1.5초`, 미리보기 `현재 위치 +1.5초: 표시할 자막이 없습니다.`로 즉시 갱신 확인. 실제 사용자 브라우저에서도 자막 꺼짐·싱크 +2.2초 상태를 재현한 뒤 자막을 켜고 싱크 0→+3.0→0초로 바꾸자 표시 자막이 각각 이전/현재 구간으로 즉시 바뀌는 것을 확인(0초가 중국어 원문 타임라인과 일치, +2.2초는 2.2초 늦게 표시). v1.8.1 (자막 타임라인 밀림 수정): 12.5시간 중국 드라마 영상의 `get_panel`은 zh-Hant 4805행 중 45행, ko 7485행 중 44행이 텍스트 없는 자리표시자였고 기존 파서는 이를 먼저 버린 뒤 `sync.length - items.length`를 오프셋으로 적용해 자막이 수십 행 앞/뒤로 밀림. 수정 후 합성 fixture(텍스트 없는 행이 중간에 섞인 4행) 테스트 통과, 실제 영상에서 zh-Hant 첫 cue 2.633초·마지막 45009.232초, 23243초 부근 원문 “正該如此…大機緣”이 YouTube 한국어 캡션 “북서쪽으로 향함 그들이 뭔가 좋은 기회를 발견한 걸까요?”와 같은 시각·같은 장면으로 일치, ko 트랙과도 내용 일치 확인. v1.8.0 (원본 트랙 오선택 수정): 12.5시간 중국 드라마 영상(제목 전통 한자, `defaultAudioLanguage` 없음, ASR 트랙 없음, 번역 자막 10개·한국어 로케일에서 `ms`가 첫 트랙)에서 기존에는 `.ms`(말레이어)를 골라 말레이어→한국어로 이중 번역하던 것을, 이제 제목 문자 힌트로 `zh-Hant`(중국어 번체)를 선택하는 것을 확인. 패널 추적 표시 `원본 중국어(번체) → 한국어 · 자막 트랙 10개`, 모의 LLM 첫 요청 원문이 중국어(번체) 대사(“我需要寒玉髓…”)이고 정밀 싱크 4904줄 완료 확인. 단위 테스트에 다국어 자동 트랙 선택(한자 간체/번체·한국어·일본어·스페인어·defaultAudioLanguage 우선) 추가. v1.7.2: 헤드리스에서 확장을 `chrome.runtime.reload()`로 재로드한 뒤 기존 유튜브 탭의 “번역 다시 실행” 클릭 → `확장 연결이 끊겼습니다. 유튜브 페이지를 새로고침(F5)한 뒤 다시 시도하세요.` 상태·진행 표시 없음 확인(기존 원시 `sendMessage` 오류 대체). 새 프로필 정상 경로는 모의 LLM 338줄 번역 완료 유지 확인. v1.7.1: 닫힌 포트(`127.0.0.1:9`)로 재시도 후 6.1초 만에 “LLM 서버에 연결하지 못했습니다 (127.0.0.1:9): Failed to fetch …” 구체 오류 표시 확인; `Bearer "test-key"` + 공백/줄바꿈/따옴표가 섞인 키와 따옴표 감싼 주소로도 338줄 번역 완료(정리 로직 확인); 실제 OpenCode Go 공식 주소·현재 키로 HTTP 200 응답 확인. 163줄 TED 스크립트를 영어 원문으로 가져와 번역·표시, 캐시 재로드 시 LLM 호출 0회, 잘못된 키에서 HTTP 401 오류 표시 후 정상 키로 복구, 슬라이더(글자 크기/위치/배경/싱크)·표시 방식 변경 즉시 반영, 패널 클릭이 유튜브로 전파되지 않음. v1.7.0 (정밀 싱크): 유튜브 스크립트 163행을 문장·구간별 338큐로 분할(평균 3.26초, 중앙값 3.11초, p90 5.48초, 최대 9.2초), 각 행의 시작/끝과 전체 커버리지 보존 확인(단위 테스트). 모의 LLM E2E에서 28.56초 지점: 정밀 싱크 켜짐이면 원문 “How are you?”·번역 “번역 1”만 표시, 끄면 같은 시각에 8.6초 원본 행 전체 표시(캐시 키 `...|ps1`/`ps0`, 스키마 `v4`). 실제 OpenCode Go로 338/338줄 완료·캐시 채움 확인(첫 번역 예: “Good morning.”→“좋은 아침입니다.”, “How are you?”→“어떠세요?”). v1.6.0 (독립 리뷰 반영): 단위 테스트·구문·Python 컴파일 통과(당시 카탈로그 34종 엔드포인트 전수, 현재 36개, zh-TW→zh-Hant, sameLanguage, 신뢰 URL). 모의 LLM E2E: 첫 묶음 요청 인덱스 `[0,1,2,3]` 지역 인덱스로 163/163줄 완료·캐시 `v3|...` 저장 확인; 원문만 모드에서 LLM 요청 0회 후 원문+번역으로 전환하자 자동으로 163줄 번역 완료; 저장된 키가 틀린 상태에서 입력칸에 `test-key`를 입력만 하고(change 이벤트 없이) Enter를 누르자 화면 값으로 163줄 번역 완료. v1.1.2: 당시 LLM 목록 34종(현재 36개, 옵션에 Hermes 접두어 없음), OpenCode Zen·OpenCode Go 별도 항목, OpenCode Go 공식 주소 `https://opencode.ai/inference/go/openai/v1`. v1.5.0 (전체 검증 리뷰): 단위 테스트·구문 검사 통과. 헤드리스 모의 LLM E2E: 시작 시 진행 기록 27개(최근 25+오래된 2) → 20개만 유지·오래된 것 삭제 확인; 자막 꺼짐 상태에서 번역 언어 변경 → LLM 요청 0회·꺼짐 상태 유지; 꺼짐 상태에서 “번역 다시 실행” → 자막 자동 켜짐 후 163줄 번역 완료, 요청 프롬프트에 안전 문구·귀엽게 스타일·한국어 대상 포함 확인; 실제 OpenCode Go(`deepseek-v4.1-flash`) + 쌍남자 스타일로 재생 위치 600초에서 실행 → 4.9초에 첫 1/6묶음 완료 확인. UI: 번역 언어 22개(사용자 언어 자동 포함), 스타일 8개, 직접 입력 필드 숨김/표시 확인. 비밀키 스캔 0건, Hermes 카탈로그 전수(당시 34종, 현재 36개) 프로바이더에 키 값 없음.
v1.4.0: 번역 스타일 8종(기본·귀엽게·쌍남자·반말·존댓말·재치·초간결·직접 입력) UI와 프롬프트 반영 확인(모의 요청 system에 "Cute, playful…" 포함, `reasoning_effort:none`), 사용자 언어 자동(브라우저 ko-KR → 번역 언어 “사용자 언어 (한국어)”, 원본 영어 → 한국어 진행 확인), 직접 입력 선택 시 커스텀 지시 필드 표시 확인. v1.3.0: 재생 위치 600.5초에서 실행 → 0.5초에 현재 원문 표시, 4.4초에 현재 번역문 표시(이때 진행 1/6묶음, `현재 위치 우선`), 중간에 자막 끄기→켜기 후 `남은 159줄 · 6묶음 · 이미 4줄 완료 · 현재 위치 우선`으로 재개해 24.8초에 163줄 완료. v1.2.1: 프로바이더를 선택한 상태면 확장 로드 시 API 주소를 카탈로그 최신 주소(OpenCode Go 공식 주소)로 자동 정렬해 기존 저장값(`/zen/go/v1`)이 남지 않게 함. v1.2.0(실제 키 E2E): OpenCode Go + deepseek-v4.1-flash, TED 163줄을 5묶음/동시 6요청으로 28.1초 만에 완료(2.0초 진행 알약 0/5 → 24.1초 2/5 → 26.1초 4/5 → 28.1초 번역 완료), 28.4초 지점 오버레이에 원문+한국어 번역 표시 확인. 같은 14줄 묶음이 `reasoning_effort:none` 적용 전 13.2초 → 적용 후 5.1초. DeepSeek 직접 API(deepseek-flash)는 해당 키로 HTTP 402 Insufficient Balance 확인 → 확장에서 즉시 잔액 부족 안내.
