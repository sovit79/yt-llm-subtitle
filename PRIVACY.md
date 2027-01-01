# 개인정보 처리방침 — 유튜브 자막 번역 말투 8종 - 내 LLM으로 다시 번역

시행일: 2027-01-01

이 확장 프로그램은 사용자가 직접 연결하는 LLM API 방식과 선택형 선불 크레딧 방식을 제공합니다. 두 방식의 데이터 흐름이 다릅니다.

## 1. 내 LLM API 키를 사용하는 방식

- 확장 설정, 사용자가 입력한 API 주소·모델·API 키, 번역 캐시와 진행 상태는 브라우저의 확장 로컬 저장소(`chrome.storage.local`)에 저장됩니다.
- 확장은 YouTube에서 영상의 자막을 읽어옵니다. YouTube 자막 텍스트와 번역 요청은 사용자가 지정한 LLM API 주소로 전송됩니다. 이 방식에서는 번역 요청이 개발자 프록시를 통과하지 않습니다.
- API 제공자는 요청을 처리하기 위해 자막 텍스트와 API 키를 받을 수 있으며, 보유·이용 방식은 사용자가 선택한 제공자와 모델의 약관·개인정보 처리방침에 따릅니다.

## 2. 선불 크레딧을 사용하는 방식

- 번역할 자막과 모델 요청은 개발자가 운영하는 Cloudflare Worker 프록시(`https://yt-llm-subtitle-proxy.sovit79.workers.dev`)로 전송되고, 프록시가 OpenCode Inference(`https://opencode.ai/inference/go/openai/v1/chat/completions`)로 전달합니다. 크레딧 라이선스 키도 요청 인증을 위해 프록시에 전송됩니다.
- 크레딧 충전은 확장 패널의 '크레딧 충전 페이지 열기' 링크로 여는 결제 페이지(`https://yt-llm-subtitle-proxy.sovit79.workers.dev/buy`)에서 PayApp(원화) 또는 PayPal(USD)로 진행하며, 링크에는 유입 표식(`utm_source=ext&utm_medium=in-extension&utm_campaign=yt-llm-subtitle&utm_content=panel_buy`)이 붙습니다. 결제 페이지에서 입력한 이메일 주소는 라이선스 키 발급·재발송에 사용됩니다.
- 프록시는 17개 모델 ID를 허용하며 기본 모델은 `deepseek-v4.1-flash`입니다. 사용자가 고른 모델에 따라 OpenCode가 해당 모델 제공자에게 요청을 전달합니다.
- OpenCode(Anomaly Innovations, Inc., 미국)는 자체 개인정보처리방침에서 프롬프트를 상위 모델 제공자에게 전달하며 OpenCode가 저장하지 않는다고 밝히고 있습니다(호스팅 에이전트 제품 제외 — 이 확장은 해당하지 않음). 모델 제공자별 보유기간은 모델마다 다릅니다.
- Vercel 대체(폴백) 경로는 운영 서버에 설정되어 있습니다(2027-01-01 확인). OpenCode가 HTTP 402 또는 429를 반환하면 같은 번역 요청이 Vercel AI Gateway(`https://ai-gateway.vercel.sh/v1/chat/completions`, 모델 `deepseek/deepseek-v4.1-flash`)로 다시 전송되고, 그 뒤 실제 추론은 해당 모델 제공자가 처리합니다.
- 프록시의 코드상 Durable Object에는 자막 본문을 저장하지 않습니다. 다만 요청은 추론 제공자에게 전달되며, 각 중계·모델 제공자의 보유 및 처리 조건이 적용됩니다.
- 라이선스 키 원문은 잔액 확인에 쓰이고, 서버의 크레딧 원장에는 키의 SHA-256 해시가 저장됩니다. 원장에는 크레딧 잔액·누적 충전/사용량·누적 토큰 수·사용 시각·비활성화 상태도 기록됩니다.
- 운영 로그에는 요청 상태, 모델, 토큰 수, 차감 크레딧, 잔액, 라이선스 해시 앞부분이 기록될 수 있습니다. Worker 로그는 Cloudflare Workers Logs(`observability.enabled = true`)에 수집되며, Cloudflare 문서상 Workers Logs 보존 기간은 최대 7일입니다.

## 3. 결제·주문·라이선스 재발송

- 크레딧 구매 시 주문과 라이선스 키 재발송을 위해 이메일 주소, 이메일 해시, AES-GCM으로 암호화한 라이선스 키, 라이선스 해시, 주문 ID·플랜·금액·통화·결제 상태·시각·결제 제공자 참조값을 저장합니다. 유입 경로 표식(UTM)과 요청 브라우저 분류(UA class)가 함께 저장될 수 있습니다.
- PayApp 결제 요청에는 사용자가 입력한 휴대전화 번호 전체가 `recvphone`으로 전달됩니다. 주문 기록에는 전화번호 전체가 아니라 끝 네 자리만 저장합니다. PayPal 결제는 PayPal의 결제 페이지에서 진행되며, 결제 금액·통화·상품명·주문 ID가 PayPal에 전달됩니다.
- 라이선스 키 이메일은 ① 결제 완료 직후(주문당 1회) ② 사용자가 상단 결제 페이지에서 키 재발송을 요청할 때 ③ 관리자가 재발송할 때 발송됩니다.
- 이메일 발송에는 Resend(Plus Five Five, Inc., 미국)를 사용합니다(2027-01-01 운영 서버 secret 목록 실측: `RESEND_API_KEY` 설정, `FORMSUBMIT_TO` 미설정). 보낸 사람 주소는 `noreply@mail.salesconquest.online`이며, Resend API(`https://api.resend.com/emails`)로 수신자 이메일 주소, 라이선스 키, 플랜·크레딧·금액·결제일, 메일 본문이 전송되고 같은 내용의 사본이 개발자 운영 메일함(BCC)으로도 발송됩니다. Resend는 데이터를 미국에 저장하며 이메일·로그를 30일 보관한다고 밝히고 있습니다.
- 결제 정보는 선택한 결제 제공자가 처리합니다. 개발자가 카드 번호나 보안 코드를 이 프록시의 주문 기록에 저장하는 흐름은 코드에서 확인되지 않았습니다.

## 4. 외부 서비스 및 국외 처리

크레딧 방식은 아래 외부 서비스를 이용합니다. 전송은 해당 서비스 API에 대한 HTTPS 호출로 번역·결제·메일 발송 시점에 이루어지며, 데이터는 대한민국 밖(미국 등)으로 전송될 수 있습니다.

| 수령자 | 국가/지역 | 목적 | 전달 항목 | 보유기간(공개 자료 기준) |
|---|---|---|---|---|
| Cloudflare, Inc. | 미국, 전 세계 네트워크 | Worker 실행, Durable Object 원장·주문 저장, 운영 로그 | 자막 텍스트(전달 후 저장 안 함), 라이선스 해시·크레딧 원장, 주문 기록, 요청 로그 | 원장·주문: 자동 삭제 없음 / 로그: 최대 7일 |
| Anomaly Innovations, Inc. (OpenCode) | 미국 | 크레딧 번역 추론 중계 | 자막 텍스트, 모델 요청 | 프롬프트 미저장(상위 모델 제공자로 전달) |
| 모델 제공자 12개사 (§4-1 표 참조) | 미국·중국·싱가포르 | 실제 추론 | 자막 텍스트 | 제공자별 상이 — 로그 30일(OpenAI·Anthropic·Alibaba Cloud·SpaceXSI), 55일(Google), 다수 고정기간 미공개 |
| Vercel Inc. (Vercel AI Gateway) | 미국 | 폴백 추론(설정됨), 게이트웨이 메타데이터 로그 | 자막 텍스트(402/429 폴백 시) | 게이트웨이 메타데이터 로그 30일 |
| Plus Five Five, Inc. (Resend) | 미국 | 라이선스 키 이메일 발송 | 수신자 이메일, 라이선스 키, 플랜·금액·결제일 | 이메일·로그 30일 |
| 주식회사 유디아이디 (PayApp) | 대한민국 | PayApp 결제 | 휴대전화 번호 전체, 결제 금액, 상품명, 주문 ID | PayApp 개인정보처리방침 |
| PayPal (PayPal Holdings, Inc.) | 미국 법인 · 수령 계정은 대한민국 등록 개인 명의 PayPal 계정 | PayPal 결제 | 결제 금액·통화, 상품명, 주문 ID | PayPal 개인정보처리방침 |

- Cloudflare Worker 설정에는 처리를 특정 국가·지역으로 제한하는 설정이 없으며, Durable Object 저장 리전도 별도 지정되어 있지 않습니다. Cloudflare 문서에 따르면 Durable Object는 별도 지정이 없으면 최초 요청에 가까운 데이터센터에 생성되고 생성 후 위치가 바뀌지 않으므로, 특정 국가·지역에 고정되지 않습니다(2027-01-01 확인). 따라서 관련 기록이 대한민국 밖에서 처리·저장될 수 있습니다.
- PayPal 결제는 PayPal 법인(PayPal Holdings, Inc., 미국)이 처리하고 대금은 개발자의 대한민국 등록 PayPal 계정으로 수취됩니다. 수령 계정은 별도 사업자·법인 계정이 아니라 이메일 주소로 식별되는 개인 명의 PayPal 계정이며, 확장 결제 페이지에 수령 이메일 주소가 표시됩니다. 한국 등록 PayPal 계정끼리는 송수취가 되지 않아 국내 결제는 PayApp(원화)으로 안내하고 PayPal(USD)은 해외 등록 계정 보유자용으로 제공합니다(저장소 `proxy/src/buy.js`·`docs/index.html` 안내, 2027-01-01 확인).
- Vercel AI Gateway 문서는 Vercel이 요청·응답 본문을 요청 완료 후 보유하지 않는다고 설명하지만, 상위 모델 제공자의 처리 조건은 별도입니다.

### 4-1. 모델 제공자별 법인·국가·보유기간 (공개 자료 기준, 2027-01-01 확인)

프록시가 허용하는 17개 모델 ID의 접두어를 기준으로, 실제 추론을 처리하는 모델 제공자는 아래와 같습니다. 각 사의 공개 개인정보처리방침·데이터 보존 문서를 기준으로 기재했으며, 고정 보존기간을 공개하지 않는 제공자는 '고정기간 미공개'로 표시했습니다.

| 모델 ID 접두어 | 법인명(공식 표기) | 국가 | API 입력·출력 보유기간(공개 자료) |
|---|---|---|---|
| `deepseek*` (기본 모델) | Hangzhou DeepSeek Artificial Intelligence Co., Ltd. | 중국 | 고정기간 미공개(필요한 기간 보유). Open Platform 정책상 **별도 서면 약정이 없으면 입력·출력을 암호화·비식별화 전제로 모델 학습·평가·개선에 사용할 수 있음** |
| `glm*` | JINGSHENG HENGXING TECHNOLOGY PTE. LTD. (Z.ai) | 싱가포르 | 고정기간 미공개 — 대화 삭제 시 백엔드에서 즉시 삭제한다고 명시 |
| `gpt*` | OpenAI OpCo, LLC | 미국 | API 입력·출력은 기본적으로 모델 학습에 미사용(명시적 옵트인 제외), 남용 모니터링 로그 최대 30일 |
| `gemini*` | Google LLC | 미국 | 유료 API의 프롬프트·응답은 제품 개선에 미사용, 로그 기본 최대 55일 보관 |
| `claude*` | Anthropic, PBC (EEA·영국·스위스는 Anthropic Ireland, Limited) | 미국 | 입력·출력 30일 이내 자동 삭제(계약상 ZDR 적용 시 예외, 플래그된 대화 최대 2년) |
| `kimi*` | NOVASCENT PRIVATE LIMITED (Moonshot AI / Kimi) | 싱가포르 | 고정기간 미공개. Open Platform 기본 정책은 기업 고객 데이터 미학습, ZDR은 응답 반환 즉시 삭제 |
| `minimax*` | Nanonoble Pte. Ltd. | 싱가포르 | 고정기간 미공개(필요한 기간 보유) |
| `qwen*` | Alibaba Cloud (Singapore) Private Limited | 싱가포르 | 기본 30일 이내 보관, ZDR 계약 시 미보관(메타데이터·과금 로그 제외) |
| `grok*` | SpaceX Super Intelligence LLC | 미국 | API 요청·응답 감사 목적으로 30일 보관, 명시적 허용 없이는 학습 미사용, 셀프서비스 ZDR 제공 |
| `hy*` | Tencent Cloud International Pte. Ltd. | 싱가포르 | 고객 콘텐츠는 지시된 처리 완료 시 삭제 후 미보관(서비스 생성 콘텐츠 최대 7일) |
| `step*` | Sparkling AI Pte. Ltd. | 싱가포르 | 고정기간 미공개(목적에 필요한 기간) |
| `longcat*` | Beijing Kuxun Interactive Technology Co., Ltd. | 중국 | 고정기간 미공개(합리적으로 필요한 기간) |

- 기본 모델 `deepseek-v4.1-flash`를 선택하면 자막 텍스트가 DeepSeek에 전달되며, DeepSeek은 위와 같이 별도 서면 약정이 없는 한 입력·출력을 모델 학습에 사용할 수 있다고 명시합니다. 모델별 처리 조건은 해당 제공자의 정책이 우선합니다.
- 근거 문서(2027-01-01 확인): DeepSeek 개인정보처리방침·DeepSeek Open Platform 개인정보처리방침(cdn.deepseek.com/policies), Z.ai Privacy Policy(docs.z.ai/legal-agreement/privacy-policy), OpenAI Your data(developers.openai.com/api/docs/guides/your-data)·OpenAI Privacy Policy, Gemini API terms·logs policy(ai.google.dev/gemini-api), Anthropic privacy center·commercial terms, Kimi Open Platform privacy policy·zero-data-retention, MiniMax privacy policy(platform.minimax.io), Alibaba Cloud Model Studio data retention policy, xAI API docs FAQ·SpaceXSI Privacy Policy(x.ai/legal/privacy-policy), Tencent Cloud Hunyuan DPA, StepFun privacy policy, LongCat privacy policy(longcat.ai/platform/private/policy).

## 5. 보유기간 및 이용자 문의

- 브라우저에 저장된 데이터는 확장 설정에서 캐시를 삭제하거나 확장을 제거하면 삭제할 수 있습니다.
- 서버의 Durable Object에 저장되는 크레딧 원장·주문 기록에는 코드상 자동 삭제나 TTL 설정이 없어, 운영자는 삭제 요청을 받을 때까지 보관합니다.
- 그 밖의 보유기간: Workers 로그 최대 7일(Cloudflare 문서), Vercel 게이트웨이 메타데이터 로그 30일(Vercel 문서), Resend 이메일·로그 30일(Resend 문서), OpenCode 프롬프트 미저장(모델 제공자별 보유기간은 §4-1 표 참조).
- 계정·주문·라이선스 등 데이터 삭제나 개인정보 처리 문의는 GitHub Issues를 이용해 주세요: https://github.com/sovit79/yt-llm-subtitle/issues

## English summary

This extension offers two data paths. In your-own-key mode, settings, the user-provided API key, cache, and progress stay in the browser extension's local storage; caption text is sent to the LLM endpoint selected by the user, not through the developer's proxy.

In prepaid-credit mode, caption requests pass through the developer's Cloudflare Worker (`yt-llm-subtitle-proxy.sovit79.workers.dev`) to OpenCode Inference (Anomaly Innovations, Inc., United States), which forwards prompts to the selected model provider. The proxy allows 17 model IDs and defaults to `deepseek-v4.1-flash`. A Vercel AI Gateway fallback (Vercel Inc., United States, model `deepseek/deepseek-v4.1-flash`) is configured in production and is used when OpenCode returns HTTP 402 or 429; the production health endpoint confirmed the fallback key is configured (2027-01-01). OpenCode states that prompts are passed to the upstream model provider and not stored by OpenCode; per-model provider retention varies. The extension links to the credit top-up page (`https://yt-llm-subtitle-proxy.sovit79.workers.dev/buy?utm_source=ext&utm_medium=in-extension&utm_campaign=yt-llm-subtitle&utm_content=panel_buy`), where payment is made via PayApp (KRW) or PayPal (USD).

The credit service stores a SHA-256 license-key hash, credit ledger, aggregate token usage, timestamps, and status. Operational logs may include request status, model, token usage, credit charge/balance, and part of the license hash; Workers Logs are retained for up to 7 days per Cloudflare documentation. Purchase and key-resend records may include the buyer's email, an email hash, an AES-GCM encrypted license key, order/payment metadata, provider references, UTM data, the requesting browser class, and the last four digits of a PayApp phone number. The full phone number is sent to PayApp (UDID Co., Ltd., Korea) for the payment request; PayPal receives the amount, currency, item name and order ID.

License-key emails are sent through Resend (Plus Five Five, Inc., United States) immediately after payment, on a buyer's re-send request, or by an administrator; the recipient address, license key, plan/amount/date and message body are sent to Resend, which stores data in the United States and retains email and log data for 30 days per its documentation. Vercel AI Gateway metadata logs are retained for 30 days per Vercel documentation. Records in the Durable Object store have no automatic deletion in code and are kept until a deletion request is received. PayPal payments are processed by PayPal (PayPal Holdings, Inc., United States) and received into the developer's PayPal account registered in the Republic of Korea, an individual account identified by an email address whose address is shown on the extension's payment page. No storage region is configured for Cloudflare Durable Objects; per Cloudflare documentation a Durable Object is instantiated in a data center close to its first request and does not change locations afterwards, so records are not fixed to any country. Model-provider legal entities, countries and retention periods are listed in section 4-1 (official sources checked 2027-01-01); the default model's provider (DeepSeek) states that, absent a separate written agreement, submitted inputs and outputs may be used to train and improve its models after encryption and de-identification.
