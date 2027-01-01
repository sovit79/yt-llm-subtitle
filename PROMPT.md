# yt-llm-subtitle 작업 규칙 (정본 프롬프트)

- 정본은 이 폴더 하나다: D:\projects\yt-llm-subtitle (/mnt/d/projects/yt-llm-subtitle).
- 다른 복사본을 만들지 마라. ~/.hermes/work, C:\Users\sovit\src 등에 작업본을 두지 말고 여기서 직접 작업해라. 복사본이 생기면 병합 후 즉시 삭제해라.
- 크레딧 서버(Cloudflare Worker yt-llm-subtitle-proxy) 소스는 이 폴더 proxy/ 가 정본이다.
- Worker 배포 전 반드시 라이브 번들을 받아 대조해라. 라이브에만 있는 기능(퍼널 비콘 등)을 덮어 지우지 마라.
- admin AI 서버 설정(settings_get/set/test), 무한사용 키, 사용내역, 주문 페이지네이션/삭제 기능을 유지해라. 2027-01-01 옛 베이스 배포로 이 기능들이 사라진 사고가 있었다.
- 배포 시 secret_text 바인딩은 메타데이터에서 빼라(기존 시크릿 유지). 키 값을 코드·문서·로그에 적지 마라.
- 확장 수정 후 node --check 와 node tests/test_lib.mjs 통과 확인, 커밋 후 GitHub push.
- 스토어 자산 정본은 store/assets/ 다.
