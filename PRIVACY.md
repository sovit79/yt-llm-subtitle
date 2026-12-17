# 개인정보 처리방침 — 내 LLM으로 유튜브 자막 번역

시행일: 2026-12-17

이 확장 프로그램(이하 "확장")은 개발자 서버를 운영하지 않으며, 개발자가 사용자의 개인정보를 수집·저장·판매·공유하지 않습니다.

## 확장이 처리하는 데이터

1. **설정 및 API 키**
   - 사용자가 입력한 LLM API 주소, 모델 이름, API 키, 번역 언어·스타일·표시 설정을 브라우저의 확장 로컬 저장소(`chrome.storage.local`)에 저장합니다.
   - API 키는 사용자가 선택한 LLM API 엔드포인트로 번역 요청을 보낼 때 해당 엔드포인트의 `Authorization` 헤더에만 포함됩니다. 개발자나 다른 제3자에게 전송되지 않습니다.
2. **YouTube 자막 텍스트**
   - 확장은 YouTube 페이지에서 영상의 기존 자막/스크립트 데이터를 읽어옵니다.
   - 번역을 위해 자막 텍스트를 사용자가 설정한 OpenAI 호환 LLM API 엔드포인트로 전송합니다. 이 전송은 사용자가 직접 지정한 제공자에게만 이루어지며, 해당 제공자의 개인정보 처리방침이 적용됩니다.
3. **번역 캐시 및 진행 상태**
   - 번역 결과와 중간 진행 상태를 브라우저의 확장 로컬 저장소에 저장해 재사용·이어서 번역에 사용합니다.
   - "캐시 삭제" 버튼으로 캐시를 지우거나 확장을 삭제하면 저장된 데이터가 삭제됩니다.

## 수집하지 않는 것

- 개발자는 분석·추적·광고 도구를 사용하지 않으며, 어떤 데이터도 개발자 서버로 전송하지 않습니다.
- 확장은 YouTube 및 사용자가 지정한 LLM API 외의 웹사이트에 접근하지 않습니다. (사용자 지정 LLM 주소가 어떤 호스트든 될 수 있어 호스트 권한이 넓게 선언되어 있지만, 실제 요청은 사용자가 설정한 API 주소로만 전송됩니다.)

## 제3자

- 사용자가 선택한 LLM API 제공자는 사용자의 자막 텍스트와 API 키를 자체 정책에 따라 처리할 수 있습니다. 신뢰하는 제공자(예: 본인 서버, OpenCode 등)를 사용하세요.
- 확장은 YouTube가 제공하는 페이지·자막 데이터를 읽기 위해 YouTube에 접속합니다. YouTube/Google의 개인정보 처리방침이 적용됩니다.

## 문의

개인정보 처리방침에 대한 문의는 GitHub 저장소의 Issues를 이용해 주세요: https://github.com/sovit79/yt-llm-subtitle/issues

## 변경

이 방침이 변경되면 이 문서를 갱신하고 시행일을 업데이트합니다.

---

## English summary

The developer does not operate a server and does not collect, sell, or share personal data. Settings, the user-provided LLM API key, translation cache, and progress are stored only in the browser's `chrome.storage.local`. The API key is sent only to the LLM endpoint the user configures; YouTube caption text is fetched from YouTube and sent only to that configured endpoint for translation. No analytics, tracking, advertising, or remote code is used. Contact via GitHub Issues.
