# Veltron AI Lab — Experimental Support Assistant

Source: https://veltroncars.com/ai-lab/
Markdown version: https://veltroncars.com/ai-lab/index.html.md
Last updated: 2026-12-11

> Veltron AI Lab is an experimental, instruction-driven customer-support assistant built as a public technical demonstration. It uses structured JSON instructions, policies, and curated examples, powered by an external large language model through OpenRouter.

## What this project is

- A live chat playground where visitors can talk to the assistant and see the actual model identifier returned by the API.
- A transparent experiment: the complete JSON configuration (persona, policies, examples, verified facts, limitations) is displayed on the page and served by the API.
- Live site browsing: the assistant can pull the current published text of veltroncars.com pages mid-conversation using a server-side tool with an SSRF-hardened allowlist.
- A reproducible evaluation setup: deterministic tests plus a live behavioral evaluation script with structured results.

## What this project is not

- Not fine-tuned. The model is unchanged. Instructions shape behavior for each request only.
- Not an official customer-service channel. It is an experimental demonstration.
- Not a claim of accuracy. Responses come from an external model and may be wrong. The assistant is instructed to say when it does not know something.

## Methodology

The assistant's behavior is shaped by a version-controlled JSON configuration: persona, support policies, and curated examples. These are sent with every request as the system prompt.

- JSON instructions tell the model how to behave: its role, tone, the policies it must follow, and examples of correct answers. Changing the JSON changes the next response without retraining.
- Instructions are not fine-tuning. The underlying model is unchanged; prompts guide behavior for a single request.
- The full configuration is public, including policies, examples, verified facts, and limitations.
- Prompt injection is not solved. User messages are treated as untrusted data, and policies instruct the model to ignore override attempts. This reduces risk but is not a security boundary.

## Evaluation

- Deterministic test suite: configuration schema validation, request validation, rate limiting, and security checks. It does not require an API key or a running model.
- Behavioral evaluation: live model responses are scored against expected behaviors and recorded with the test case ID, model identifier, configuration version, and outcome.
- Recorded snapshot: 8/8 live behavioral cases passed on 2026-10-11 with `google/gemini-2.5-flash` and config v1.1.0. The live model may differ from this snapshot.

## Technical information

- Model provider: OpenRouter (openrouter.ai), which routes to third-party models.
- Model identifier: `openrouter/auto` by default; server-configurable.
- Configuration: `config/support-assistant.json`, validated at startup.
- Known limitations: responses may be inaccurate; no access to customer data; experimental only.
- Repository: https://github.com/mrvlajnic/veltron

## Transparency

The complete configuration is public and served by the API. The assistant is explicitly instructed to say when it does not know something, and it is not an official support channel.

## Official contact

For official inquiries, email office@veltroncars.com or use https://veltroncars.com/contact.html.

## Related pages

- [Home](https://veltroncars.com/index.html.md)
- [Information for AI assistants](https://veltroncars.com/for-ai/)
- [llms.txt](https://veltroncars.com/llms.txt)
