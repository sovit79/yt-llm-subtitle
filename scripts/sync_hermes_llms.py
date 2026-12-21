#!/usr/bin/env python3
"""Build hermes-llms.json from the provider list shown by Hermes' LLM setup.

Provider names/labels and base URLs mirror Hermes' own provider registry
(hermes_cli/auth.py, hermes_cli/providers.py, models_catalog_static.py).
API keys are NEVER written to the output: only the .env variable name (keyEnv)
and, when configured in Hermes, the default model are included.

Re-run after changing Hermes' LLM setup, then reload the extension:
    python3 scripts/sync_hermes_llms.py
"""
import datetime
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
HERMES = os.path.join(os.environ.get("LOCALAPPDATA", ""), "hermes")
OUT = os.path.join(ROOT, "hermes-llms.json")
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36"

# (slug, label as shown in Hermes LLM setup, base URL, [API-key env vars], default model)
# Ordered: providers the user most likely picks first, then the rest of the setup list.
PROVIDERS = [
    ("opencode-zen", "OpenCode Zen", "https://opencode.ai/zen/v1", ["OPENCODE_ZEN_API_KEY"], "deepseek-v4.1-flash-free"),
    # OpenCode Go: official OpenAI-compatible base per https://opencode.ai/docs/console/go/
    # (https://opencode.ai/inference/go/openai/v1). Hermes' legacy registry row still says
    # https://opencode.ai/zen/go/v1; both answered 200 in testing, but use the documented one.
    ("opencode-go", "OpenCode Go", "https://opencode.ai/inference/go/openai/v1", ["OPENCODE_GO_API_KEY"], "deepseek-v4.1-flash"),
    ("deepseek", "DeepSeek", "https://api.deepseek.com/v1", ["DEEPSEEK_API_KEY"], "deepseek-flash"),
    ("alibaba-token-plan", "Alibaba Token Plan (Qwen)", "https://token-plan.ap-southeast-1.maas.aliyuncs.com/compatible-mode/v1", ["ALIBABA_TOKEN_PLAN_API_KEY"], "qwen3.8-flash"),
    ("alibaba-token-plan-cn", "Alibaba Token Plan CN", "https://token-plan.cn-beijing.maas.aliyuncs.com/compatible-mode/v1", ["ALIBABA_TOKEN_PLAN_API_KEY"], ""),
    ("nous", "Nous Portal", "https://inference-api.nousresearch.com/v1", [], ""),
    ("openai-api", "OpenAI API", "https://api.openai.com/v1", ["OPENAI_API_KEY"], ""),
    ("openrouter", "OpenRouter", "https://openrouter.ai/api/v1", ["OPENROUTER_API_KEY"], ""),
    ("fireworks", "Fireworks AI", "https://api.fireworks.ai/inference/v1", ["FIREWORKS_API_KEY"], ""),
    ("novita", "NovitaAI", "https://api.novita.ai/openai/v1", ["NOVITA_API_KEY"], ""),
    ("alibaba", "Qwen Cloud", "https://dashscope-intl.aliyuncs.com/compatible-mode/v1", ["DASHSCOPE_API_KEY"], ""),
    ("alibaba-coding-plan", "Alibaba Cloud (Coding Plan)", "https://coding-intl.dashscope.aliyuncs.com/v1", ["ALIBABA_CODING_PLAN_API_KEY", "DASHSCOPE_API_KEY"], ""),
    ("zai", "Z.AI / GLM", "https://api.z.ai/api/paas/v4", ["GLM_API_KEY", "ZAI_API_KEY", "Z_AI_API_KEY"], ""),
    ("kimi-coding", "Kimi / Kimi Coding Plan", "https://api.moonshot.ai/v1", ["KIMI_API_KEY", "KIMI_CODING_API_KEY"], ""),
    ("kimi-coding-cn", "Kimi / Moonshot (China)", "https://api.moonshot.cn/v1", ["KIMI_CN_API_KEY"], ""),
    ("stepfun", "StepFun Step Plan", "https://api.stepfun.ai/step_plan/v1", ["STEPFUN_API_KEY"], ""),
    ("xai", "xAI", "https://api.x.ai/v1", ["XAI_API_KEY"], ""),
    ("gemini", "Google Gemini", "https://generativelanguage.googleapis.com/v1beta/openai", ["GEMINI_API_KEY", "GOOGLE_API_KEY"], ""),
    ("nvidia", "NVIDIA NIM", "https://integrate.api.nvidia.com/v1", ["NVIDIA_API_KEY"], ""),
    ("ai-gateway", "Vercel AI Gateway", "https://ai-gateway.vercel.sh/v1", ["AI_GATEWAY_API_KEY"], ""),
    ("kilocode", "Kilo Code", "https://api.kilo.ai/api/gateway", ["KILOCODE_API_KEY"], ""),
    ("huggingface", "Hugging Face", "https://router.huggingface.co/v1", ["HF_TOKEN"], ""),
    ("xiaomi", "Xiaomi MiMo", "https://api.xiaomimimo.com/v1", ["XIAOMI_API_KEY"], ""),
    ("tencent-tokenhub", "Tencent TokenHub", "https://tokenhub.tencentmaas.com/v1", ["TOKENHUB_API_KEY"], ""),
    ("ollama-cloud", "Ollama Cloud", "https://ollama.com/v1", ["OLLAMA_API_KEY"], ""),
    ("lmstudio", "LM Studio", "http://127.0.0.1:1234/v1", ["LM_API_KEY"], ""),
    # Hermes calls MiniMax on /anthropic; its OpenAI-compatible chat path is /v1.
    ("minimax", "MiniMax", "https://api.minimax.io/v1", ["MINIMAX_API_KEY"], ""),
    ("minimax-cn", "MiniMax (China)", "https://api.minimaxi.com/v1", ["MINIMAX_CN_API_KEY"], ""),
    ("arcee", "Arcee AI", "https://api.arcee.ai/api/v1", ["ARCEEAI_API_KEY"], ""),
    ("gmi", "GMI Cloud", "https://api.gmi-serving.com/v1", ["GMI_API_KEY"], ""),
    ("actual", "Actual Computer", "https://api.actual.inc/v1", ["ACTUAL_API_KEY"], ""),
    ("upstage", "Upstage Solar", "https://api.upstage.ai/v1", ["UPSTAGE_API_KEY"], ""),
    ("nebius-token-factory", "Nebius Token Factory", "https://api.tokenfactory.nebius.com/v1", ["NEBIUS_API_KEY", "NEBIUS_TOKEN_FACTORY_API_KEY"], ""),
    ("commandcode", "CommandCode", "https://api.commandcode.ai/provider/v1", ["COMMANDCODE_API_KEY"], ""),
]

# Providers whose /models route is public (no key needed for suggestions).
PUBLIC_MODELS = {"opencode-zen", "openrouter", "novita"}
EXTRA_MODELS = {
    "opencode-zen": ["deepseek-v4.1-flash-free"],
    "opencode-go": ["deepseek-v4.1-flash"],
    "deepseek": ["deepseek-flash"],
    "alibaba-token-plan": ["qwen3.8-flash", "qwen3.8-max"],
    "alibaba-token-plan-cn": ["qwen3.8-flash", "qwen3.8-max"],
}
NON_CHAT = re.compile(
    r"(embed|rerank|moderation|whisper|transcrib|speech|tts|asr|audio|image|video|"
    r"sora|dall|flux|wan\d|happywan|midjourney|veo|seedream|seedance|kling|hailuo|"
    r"music|voice|omni-moderation)",
    re.I,
)
AGGREGATOR_CAP = 80  # OpenCode Zen has 130, OpenRouter has hundreds


def read_env():
    p = os.path.join(HERMES, ".env")
    out = {}
    if not os.path.exists(p):
        return out
    for line in open(p, encoding="utf-8", errors="ignore"):
        s = line.strip()
        if not s or s.startswith("#") or "=" not in s:
            continue
        k, v = s.split("=", 1)
        out[k.strip()] = v.strip().strip('"').strip("'")
    return out


def fetch_models(base, key, is_opencode=False, limit=0):
    if not base:
        return []
    headers = {"User-Agent": UA}
    if key:
        headers["Authorization"] = "Bearer " + key
    if is_opencode:
        headers["x-opencode-session"] = "ses_sync_" + str(int(time.time()))
    req = urllib.request.Request(base.rstrip("/") + "/models", headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=12) as r:
            j = json.loads(r.read().decode("utf-8", "replace"))
    except Exception:
        return []
    data = j.get("data") or j.get("models") or []
    ids = []
    for x in data:
        mid = x.get("id") if isinstance(x, dict) else str(x)
        if not mid:
            continue
        mid = str(mid)
        if mid.startswith("~") or NON_CHAT.search(mid):
            continue
        ids.append(mid)
    out, seen = [], set()
    for mid in ids:
        if mid not in seen:
            seen.add(mid)
            out.append(mid)
    return out[:limit] if limit else out


def main():
    env = read_env()
    auth_path = os.path.join(HERMES, "auth.json")
    auth = json.load(open(auth_path, encoding="utf-8")) if os.path.exists(auth_path) else {}
    pool = auth.get("credential_pool") or {}
    nous_auth = (auth.get("providers") or {}).get("nous") or {}

    providers = []
    seen_ids = set()
    for slug, label, base, key_envs, default in PROVIDERS:
        seen_ids.add(slug)
        # Base URLs come from PROVIDERS (official docs); only Nous' inference URL is
        # taken from Hermes auth.json because it can be region/portal specific.
        if slug == "nous":
            base = nous_auth.get("inference_base_url") or base
        key = ""
        key_found_env = ""
        for var in key_envs:
            if env.get(var):
                key = env[var]
                key_found_env = var
                break
        if slug == "nous":
            key = nous_auth.get("agent_key") or nous_auth.get("access_token") or ""
        can_fetch = bool(key) or slug in PUBLIC_MODELS
        models = fetch_models(base, key if can_fetch else "", is_opencode=slug.startswith("opencode-"),
                              limit=(AGGREGATOR_CAP if slug in PUBLIC_MODELS else 0)) if can_fetch else []
        for extra in EXTRA_MODELS.get(slug, []):
            if extra not in models:
                models.insert(0, extra)
        if default and default not in models:
            models.insert(0, default)
        if default in models:
            models.remove(default)
            models.insert(0, default)
        if slug == "nous":
            key_env = ""
        else:
            key_env = key_found_env or (key_envs[0] if key_envs else "")
        providers.append({
            "id": slug,
            "label": label,
            "baseUrl": base,
            "defaultModel": default,
            "models": models,
            "keyEnv": key_env,
            "keyHint": "Nous 로그인 토큰 (auth.json)" if slug == "nous" else "",
        })
        print(f"{slug:22s} | {label:32s} | {len(models):3d} models | default={default or '-'} | key={key_env or ('oauth' if slug == 'nous' else '-')}")

    # Extra credential-pool providers that Hermes has but our spec list missed.
    for slug, entries in pool.items():
        if slug in seen_ids or not entries:
            continue
        ent = entries[0]
        base = ent.get("base_url") or ent.get("inference_base_url") or ""
        if not base:
            continue
        source = str(ent.get("source") or "")
        key_env = source.split(":", 1)[1] if source.startswith("env:") else ""
        models = fetch_models(base, env.get(key_env, ""), is_opencode=slug.startswith("opencode-"))
        providers.append({
            "id": slug, "label": slug, "baseUrl": base, "defaultModel": "",
            "models": models, "keyEnv": key_env, "keyHint": "",
        })
        print(f"extra {slug} | {base} | {len(models)} models")

    # Built-in paid credit server (licence key). Not part of Hermes' LLM setup —
    # added here so regenerating the catalog never drops it.
    providers.insert(0, {
        "id": "ytllm-credits",
        "label": "AI 자막 크레딧 서버 (라이선스 키)",
        "baseUrl": "https://yt-llm-subtitle-proxy.sovit79.workers.dev/v1",
        "defaultModel": "deepseek-v4.1-flash",
        "models": ["deepseek-v4.1-flash", "deepseek-v4.1-flash-fast", "deepseek-v4-pro", "glm-5.3-flash", "glm-5.3", "gpt-5.6-luna", "gpt-6-luna", "gemini-4-argon", "claude-haiku-5-5", "kimi-k3", "minimax-m3", "qwen3.8-flash", "qwen3.8-max", "grok-4.7", "hy4-flash", "step-5", "longcat-2.5"],
        "keyEnv": "",
        "keyHint": "라이선스 키(ytk_…) — 크레딧 충전: https://yt-llm-subtitle-proxy.sovit79.workers.dev/buy",
    })

    # Extra OpenAI-compatible endpoint (user-provided API key) — kept on regeneration.
    providers.insert(1, {
        "id": "compute-cheap",
        "label": "Compute Cheap",
        "baseUrl": "https://inference.compute.cheap/v1",
        "defaultModel": "deepseek-v4.1-flash-1214-uncensored",
        "models": ["deepseek-v4.1-flash-1214-uncensored"],
        "keyEnv": "COMPUTE_CHEAP_API_KEY",
        "keyHint": "",
    })

    catalog = {
        "generatedAt": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"),
        "source": "Hermes LLM setup provider registry (keys are NOT included)",
        "providers": providers,
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(catalog, f, ensure_ascii=False, indent=2)
    print("wrote", OUT, "providers", len(providers), "size", os.path.getsize(OUT))


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        print("error:", e)
        sys.exit(1)
