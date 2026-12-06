# Emberpath

> OpenAI-compatible model gateway with external providers, routing, failover, quotas, a trace for every request and optional per-request cognitive signals.

[Agent index](https://hivemagnus.com/llms.txt) · [Repository](https://github.com/HiveMagnus/Emberpath) · [README](https://github.com/HiveMagnus/Emberpath#readme)

## Responsibility

Clients talk to one endpoint. Emberpath picks an upstream provider, fails over when it is safe to, enforces per-key quotas and records a trace for every request, with a separate administration API. Ollama, llama.cpp and hosted APIs are independently operated dependencies: it routes to them and never installs or manages them. Native model endpoints remain distinct from HiveMem client endpoints.

## In a Hive installation

Emberpath is part of the core profile. [Hive](https://hivemagnus.com/guides/hive.md) {{hm.suite}} installs Emberpath {{hm.version:emberpath}} (pinned since {{hm.since:emberpath}}) as a digest-pinned image, verifies external endpoints and registers verified providers. Its screens are in [HiveXUI](https://hivemagnus.com/guides/hivexui.md), reached through a separate administration listener; the native model API keeps its own listener and API keys.

Emberpath's HiveMem principal is `emberpath`, both for the static `HIVE_ROUTER_MEMORY_PROXY_TOKEN` fallback (minted with `hivemem-server issue-token --env-file hivemem.env --subject emberpath --role admin`) and for the `localId` of its Oathweave link; the setting keeps its Hive Router name. An installation from the Hive Router days whose memory data still belongs to `hive-router` moves it with HiveMem 1.9.0's `hivemem-server rename-agent --from hive-router --to emberpath`, then re-issues the token and updates the link. Hive does this during an upgrade from a release before 3.12.0, which then needs `--allow-migrations`; see the [Hive guide](https://hivemagnus.com/guides/hive.md#upgrade).

Emberpath 2.6.0 moves its router data from `emberpath-managed-format-2` to `emberpath-managed-format-3`, which adds six nullable `Trace` columns and two indexes; it is additive and fast. Every upgrade from a release before 3.14.0 to Hive 3.14.0 or later therefore needs `--allow-migrations`: the installer runs `emberpath migrate` on the restored copy of its pre-change backup, then once on the stopped live store. No earlier release reads the new format, so a code-only rollback from 3.14.0 is refused; recover with the verified pre-upgrade backup. Standalone, apply it with `emberpath migrate` (or `HIVE_AUTO_MIGRATE=true`) when upgrading. Emberpath 2.7.0 to 2.13.0 keep this format and add no migration.

## Signing in and re-authentication

Emberpath no longer handles Oathweave passwords. From 2.10.0, with `HIVE_ROUTER_AUTH_MODE=iam-oidc` (sign-in through Oathweave, as the [container example](#run-it-on-its-own) and Hive's `migrate-native` set it), `POST /api/auth/login` and `POST /api/auth/reauthenticate` (`/api/emberpath/auth/login` and `/api/emberpath/auth/reauthenticate` through the suite ingress) answer `410 Gone` with `{"error": "PASSWORD_RELAY_DISABLED", "stepUp": "/api/auth/step-up", ...}` unless `EMBERPATH_PASSWORD_RELAY=true` (default `false`). Administrators sign in through HiveXUI on Oathweave's own sign-in page, with a password and MFA or with a passkey. A script or tool that signed in to Emberpath with an Oathweave password stops working: use an Oathweave token or an Emberpath client key instead. Existing admin sessions and `GET /api/auth/me` keep working. OS mode (`HIVE_ROUTER_AUTH_MODE=os`, PAM, the default for a source installation) is no relay: its sign-in and its `POST /api/auth/reauthenticate` with the OS password are unchanged.

Hive 3.15.1's `post-upgrade` writes `EMBERPATH_PASSWORD_RELAY=false` and names an `EMBERPATH_PASSWORD_RELAY=true` it keeps; remove that line (the default is off) and run `post-upgrade` again. A standalone `iam-oidc` installation whose operators still sign in to Emberpath with their Oathweave password must set `EMBERPATH_PASSWORD_RELAY=true` before upgrading to keep doing so. The relay is deprecated: its answers carry `Deprecation`, `Sunset: Mon, 31 May 2027` and `Link: rel="deprecation"` headers, and it is removed in the next major release.

Credential, identity and policy changes need a sign-in from the last 15 minutes (`EMBERPATH_RECENT_AUTH_SECONDS`, default 900, 60 to 43200) and otherwise answer `403 STEP_UP_REQUIRED`: the writes (every method but `GET`, `HEAD` and `OPTIONS`) under `/api/client-keys`, `/api/hive/actors` and `/api/hive/upgrades`, and under the IAM proxy's `/api/iam/clients`, `/api/iam/roles` and `/api/iam/password-policy`. From 2.11.0 the IAM proxy's identity writes need one too: creating, changing or deleting people, service accounts and system users, their roles, locks and password rotation, service-account key rotation, group changes and agent enrollments under `/api/iam/users`, `/api/iam/service-accounts`, `/api/iam/system-users`, `/api/iam/groups` and `/api/iam/enrollments` (`/api/emberpath/iam/...` through the suite ingress). Revoking sessions and tokens and the PAM shim's `POST /api/iam/system-users/check` stay ungated. Reads of all these paths need only the read permission, never a step-up, so HiveXUI's API Keys page no longer asks people to verify their identity just to open it; a new key or client secret is shown once, in the answer to the write that issued or rotated it. HiveXUI is not affected by the identity-write change, because it sends `/api/iam/*` to Oathweave directly, but a script that keeps a long-lived Emberpath administrator session and writes identities through Emberpath must step up first, or call Oathweave with its own credentials. The caller confirms a sign-in with a fresh Oathweave ID token instead of a password ([step-up with an ID token](https://github.com/HiveMagnus/Emberpath/blob/v2.14.1/docs/OATHWEAVE.md#step-up-with-an-id-token)):

1. `POST /api/auth/step-up/challenge` hands out a single-use `nonce`, valid for 10 minutes.
2. The client asks Oathweave for an authorization with `prompt=login` (or `max_age`), PKCE and that nonce, for a client in `EMBERPATH_STEP_UP_AUDIENCES` (default `hivexui-emberpath`), and exchanges the code.
3. `POST /api/auth/step-up` with `{"idToken": "..."}` and an Emberpath access token of the same Oathweave session.

Emberpath checks the token's signature and issuer against `OATHWEAVE_JWKS_URL` and `OATHWEAVE_ISSUER`, its audience, the nonce, the caller's subject and session, and an `auth_time` at most `EMBERPATH_STEP_UP_MAX_AGE_SECONDS` (default 300, 1 to 3600) old and not earlier than the challenge. The session's credential, identity and policy changes then count from that `auth_time` for `EMBERPATH_RECENT_AUTH_SECONDS` (15 minutes by default), until the answer's `recentUntil`. Refusals are `401` `REAUTH_REQUIRED`, `REAUTH_STALE` or `REAUTH_INVALID` with a `reason`; without Oathweave browser sign-in configured the step-up answers `503 STEP_UP_UNAVAILABLE`. HiveXUI 0.14.0 and later do all of this when you confirm in **Verify your identity**; older HiveXUI releases used the password re-authentication, so upgrade HiveXUI with Emberpath. Step-ups are kept in memory: after an Emberpath restart, verify again.

## Client keys for agents

From Hive 3.15.2 (Magnus 3.5.0), an Ardent agent whose model is an Emberpath alias gets an Emberpath client key when it is created, because `/v1` answers every request without one with 401. Emberpath lets only a recently signed-in person issue a key, never a service token, so Magnus does not issue them: create one in **Emberpath > API Keys** in HiveXUI (issuing asks you to verify your identity), preferably limited to the alias (`allowedModels`) with the `models:read` and `inference:write` scopes, and paste it into New Agent, **Create agent from definition** or **Set Emberpath key**. Magnus checks it against `GET <MAGNUS_ARDENT_EMBERPATH_URL>/models`, sends it only to that explicitly configured address and writes it only to the agent profile's `.env` as `ARDENT_LLAMA_API_KEY`. Alias agents created before 3.15.2 got no key; give them one with Set Emberpath key. See the [Magnus guide](https://hivemagnus.com/guides/magnus.md#in-a-hive-installation) and Magnus's [Emberpath client key](https://github.com/HiveMagnus/Magnus/blob/v3.6.0/docs/ARDENT.md#the-emberpath-client-key).

## Cognitive signals (2.13.0)

From 2.13.0, a client can ask Emberpath to measure a few signals about how a model produced an answer: token log probabilities and the entropy of the top alternatives, how stable the answer is across repeated samples, and how much of a requested reasoning budget was used. They are meant for an agent host that wants evidence about its own model calls. Everything is off by default and opted into per request, with an `emberpath_telemetry` object in the JSON body of a non-streaming `POST /v1/chat/completions` or `POST /v1/completions`. A request without the field is forwarded, answered, cached, traced and billed exactly as in 2.12.0, and the field is never forwarded to a provider. 2.13.0 has no migration.

| Option | Default | Meaning |
| --- | --- | --- |
| `logprobs` | `false` | Ask the provider for token log probabilities and summarize them |
| `topLogprobs` | `5` | Alternatives per token to ask for, 1 to 20 (legacy completions: at most 5) |
| `stabilitySamples` | `0` | Extra answers, 0 to 4, to draw from the same provider and compare |
| `reasoningBudget` | `false` | Report reasoning tokens against the requested reasoning budget |

Unknown keys and out-of-range values are refused with `400` before anything is sent upstream. The JSON answer gains a top-level `emberpath_cognitive_signals` object (schema `emberpath-cognitive-signals/1`, with the `traceId`), and the response carries `x-emberpath-cognitive-signals: attached`. When the signals cannot be attached (a streamed answer, another endpoint or a failed answer) the header says `unavailable`, the answer is left untouched and the reasons are on the trace. Only the signals the request asked for appear:

- **`tokenLogprobs`**: the mean and the lowest log probability of the first choice's tokens, and up to five positions where the best two alternatives were closest.
- **`topKEntropy`**: the mean entropy, in nats, of the renormalized top-k distribution, with how much of the distribution the known alternatives covered.
- **`stability`**: the same request sent `stabilitySamples` more times to the provider that answered, compared by exact match rate and word-set similarity; `agreement` is their mean. Samples never fail over, never count against the provider's circuit breaker and never change the answer the client receives.
- **`reasoningBudget`**: the reasoning tokens the provider's usage reports beside the budget the request named (`reasoning.max_tokens` or `thinking.budget_tokens`), with their ratio.

Each signal names the provider and model that produced it and carries one provenance label. `observed` is computed exactly from values the provider returned for this request. `inferred` is an estimate with a named approximation: top-k entropy always, and reasoning tokens estimated from reasoning text. `self-reported` is what a model says about itself; Emberpath produces none, and the label is in the schema so a consumer can keep model-stated confidence beside measured signals. A signal is either `available` with a `value` or `unavailable` with a `reason` (such as `provider_unsupported`, `streaming_unsupported` or `not_returned`) and a `detail`: Emberpath never fills in what a provider did not return.

- **Providers.** Log probabilities come from `LLAMACPP`, `OPENAI_GENERIC` and `VLLM` providers when the server returns them, and from `OPENAI` and `OPENROUTER` when the model allows them; `ANTHROPIC`, `OLLAMA` and `CODEX` give `provider_unsupported`. A provider that refuses the log probability request with `400` is asked once more without it, so opting in does not make a working request fail. Stability and the reasoning budget work with any provider whose non-streaming answer reaches Emberpath as a JSON chat or completion object.
- **Cost.** Stability samples cost tokens and are charged to the client key: the quota reservation for `stabilitySamples: n` is `n + 1` times the usual one, and the key is settled with the answer's tokens plus the samples'. A telemetry request neither reads nor fills the response cache.
- **Trace.** Every request that opted in gets a `telemetry.cognitive_signals` trace event with the same envelope, with the token text left out so that a key with metadata-only traces keeps them metadata-only.

These are measurements of a model call from outside the model. Log probabilities are the only internal state an OpenAI-compatible server exposes, and the document records what activation-level telemetry from llama.cpp would need without building any of it. See [cognitive signals](https://github.com/HiveMagnus/Emberpath/blob/v2.14.1/docs/COGNITIVE_SIGNALS.md), which has a request and a full answer, and the [changelog](https://github.com/HiveMagnus/Emberpath/blob/v2.14.1/CHANGELOG.md).

## Security exporter and HTTPS to Oathweave (2.12.0)

Emberpath 2.12.0 (Hive 3.16.0 to 3.19.1) verifies the tokens of its security exporter (`GET /api/security/events`) with HiveCommon's shared Oathweave verifier (`@hivemagnus/hive-common` 0.11.1). It has no migration, and a downgrade to 2.11.0 keeps working.

- **Issuer names.** `OATHWEAVE_NATIVE_ISSUERS` (comma-separated native issuer names, Oathweave's `JWT_ISSUER`, such as `hive-iam`) replaces the deprecated `HIVE_ROUTER_IAM_ISSUER`, and the exporter also accepts `OATHWEAVE_ISSUER`. The old name is still read while the new one is unset, with a one-time warning at startup; with neither set, `hive-iam` applies. In the suite only installations moved from a native Hive Router with `migrate-native` have the old name in `config/emberpath.env`. From Hive 3.16.0, `migrate-native` writes `OATHWEAVE_NATIVE_ISSUERS` instead, and `upgrade` moves an existing `HIVE_ROUTER_IAM_ISSUER` there with the same value, after the pre-change backup and before any service starts; when the new name is already set it only removes the old one, and an https value is left as it is. Fresh installations have neither, and nothing changes for them. A code-only rollback to a release with an older Emberpath keeps `OATHWEAVE_NATIVE_ISSUERS`, which that image ignores, so it falls back to `hive-iam`: if your native issuer has another name, add `HIVE_ROUTER_IAM_ISSUER='VALUE'` back to `config/emberpath.env` first. See Hive's [Emberpath's security exporter issuer setting](https://github.com/HiveMagnus/Hive/blob/v{{hm.suite}}/UPGRADING.md#emberpaths-security-exporter-issuer-setting-from-3160), which also gives the check to run after the upgrade.
- **Exporter tokens.** A token needs exactly one audience (`HIVE_ROUTER_IAM_AUDIENCE`, default `hive-router`), a lifetime of at most 15 minutes, no session, and string `permissions` and `roles`; a token whose key is missing after a failed key refresh answers `401`. The key set is read only over HTTPS, from `OATHWEAVE_JWKS_URL` when set and otherwise from `HIVE_IAM_INTERNAL_URL`'s `/api/v1/oauth/jwks`, never following a redirect; with a plain-HTTP key set the exporter answers `503`. `HIVE_ROUTER_IAM_JWKS_MAX_AGE_MS` may exceed `HIVE_ROUTER_IAM_JWKS_REFRESH_MS` by at most one day, or startup and `check` stop. A default Oathweave issues client_credentials tokens for at most 900 seconds, so the suite is unaffected; if you raised `JWT_ACCESS_TTL` above 900 and collect these events (for example with Cindertrace's `hive` source), set that client's `lifetimeSeconds` in `IAM_MACHINE_CLIENT_POLICIES` to 900 or less before upgrading, as Hive's [Suite 3.16.0](https://github.com/HiveMagnus/Hive/blob/v{{hm.suite}}/UPGRADING.md#suite-3160-hivecommon-011-across-the-suite) notes describe.
- **HTTPS to Oathweave, loopback included.** With `HIVE_ROUTER_IAM_CLIENT_SECRET` or `EMBERPATH_HIVEMEM_CLIENT_ID` set, startup and `check` refuse a plain-HTTP `HIVE_IAM_INTERNAL_URL` or `EMBERPATH_HIVEMEM_TOKEN_URL` even on a loopback address such as `http://127.0.0.1:4200`, which is also `HIVE_IAM_INTERNAL_URL`'s default; up to 2.11.0 loopback HTTP was accepted. The suite already uses `https://oathweave:4200`. A standalone installation serves Oathweave over HTTPS and trusts its certificate with `HIVE_ROUTER_IAM_CA_CERT_PATH` or `NODE_EXTRA_CA_CERTS`.

See the [changelog](https://github.com/HiveMagnus/Emberpath/blob/v2.14.1/CHANGELOG.md) and the README's [Oathweave (IAM) integration](https://github.com/HiveMagnus/Emberpath/blob/v2.14.1/README.md#oathweave-iam-integration-optional) settings.

## Changes from 2.7.0 to 2.9.0

Hive 3.15.0 brought these in ([changelog](https://github.com/HiveMagnus/Emberpath/blob/v2.14.1/CHANGELOG.md)); none changes the data format:

- `POST /api/pull` needs a client key whose scopes include `ollama:manage` (or `*`).
- A provider's `timeoutMs` is an idle timeout for each wait (headers, then each body chunk), and its `concurrency` limits running streams. Review both on providers that serve long streams. Anthropic providers now receive `stream: true` requests and tools unless their capabilities set `streaming: false`.
- API clients get an allowlist of upstream response headers: the upstream `x-request-id` and `x-ratelimit-*` arrive as `x-emberpath-upstream-*`, and `EMBERPATH_UPSTREAM_RESPONSE_HEADERS=passthrough` restores the old behaviour. A routing denial (`403`) no longer returns `route_decision`.
- Writes through the IAM proxy need `iam:*` permissions instead of `router:admin:write`. Provider circuit breakers count failures in a 60-second window and have a half-open trial.
- Oathweave token URLs must be HTTPS off loopback: startup and `check` stop when `HIVE_IAM_INTERNAL_URL` (with `HIVE_ROUTER_IAM_CLIENT_SECRET` set) or `EMBERPATH_HIVEMEM_TOKEN_URL` is plain HTTP to another host. The suite's already are. From 2.12.0 loopback HTTP is refused too (see above).
- `EMBERPATH_TRUSTED_PROXIES` (default `loopback`) names the proxies whose `X-Forwarded-For` the admin listener believes; the Hive controller sets it when Emberpath runs on the ingress's host without a published port.
- Client keys can carry per-minute request and token limits, `maxInFlight`, daily and monthly USD budgets and model and provider allowlists, and an exact-match response cache is available (`EMBERPATH_RESPONSE_CACHE_TTL_MS`, off by default).

## Retries and execution traces

From 2.6.0, a failed upstream attempt (a `5xx`, `408` or `429`, a network error, or a stream error before the first token) is retried on the same provider only when the request is safe to repeat: a `GET`, `HEAD` or `OPTIONS`, or a request with an `Idempotency-Key` (or `X-Idempotency-Key`) header. Between attempts Emberpath waits a full-jitter exponential backoff (250 ms doubling to at most 2 s), or the upstream's `Retry-After` when that is longer. A `Retry-After` over 10 s, or a wait that would pass the request deadline, moves to the next provider at once. The deadline is the earlier of `EMBERPATH_REQUEST_DEADLINE_MS` (default 300000) after arrival and the caller's execution `deadline_ms`; no retry or failover starts after it. A stream whose bytes reached the client is never retried or spliced. Every inference-plane answer carries `x-hive-retry`: `exhausted` when Emberpath already retried or failed over and the answer is still a `5xx`, `429` or `408`, so callers should not retry it, otherwise `none`.

Clients may send the suite execution context in `x-hive-execution`, their own `x-request-id` and a W3C `traceparent`. Emberpath records them on the trace as attribution only: routing, quotas and access never read them, its own request ID and the key's `actorId` stay authoritative, invalid values are ignored, and neither `x-hive-execution` nor `x-hive-retry` is forwarded to upstream providers. `GET /api/traces` accepts `executionRoot`, `executionTask` and `executionParent`, and with any of them each trace also carries `execution` and every upstream attempt in order. HiveXUI's Agent 360 Traffic tab uses this for its **Linked to executions** view. Both listeners' `GET /health` list the capabilities `emberpath.execution-trace.v1` and `retry-signal.v1`. See [retries and execution traces](https://github.com/HiveMagnus/Emberpath/blob/v2.14.1/README.md#retries-and-execution-traces).

## Provider credentials and redirects

From 2.5.0, a stored provider credential stays with the server it was entered for. An update that changes the scheme, host or port of a provider's `baseUrl` must send the auth secret again in the same request, and give every credential default header its real value or leave it out; otherwise it is refused with `422 provider_origin_change_requires_secret`, nothing changes and the attempt is audited. A path change on the same server keeps the stored credentials, and setting `authMode` to `NONE` with the new address discards the secret. The `CODEX` provider cannot be moved: authorize it again or delete it. HiveXUI's provider form asks for the secret again before it saves such a change.

Provider requests no longer follow redirects. A provider behind a redirect, such as `http://` redirecting to `https://`, fails until `baseUrl` is set to the final address; the trace and health error name the target. Provider reads and configuration exports show `[redacted]` for default header values that may carry a credential, and sending `[redacted]` back keeps the stored value. See [editing a provider](https://github.com/HiveMagnus/Emberpath/blob/v2.14.1/README.md#editing-a-provider).

## Run it on its own

Emberpath 2.x ships only as the container image `ghcr.io/cheftaco/emberpath`. `@hivemagnus/emberpath` is not on npm, and the npm package `@hivemagnus/hive-router` is the legacy Hive Router 1.x line: npm resolves it to `1.2.2`, which still bundles the old console. Requires Docker and OpenSSL. The image serves both listeners with TLS and has no PAM, so it runs with `HIVE_ROUTER_AUTH_MODE=iam-oidc`, and administrators sign in through HiveXUI with Oathweave browser sign-in; Emberpath's own password sign-in answers `410 Gone` unless the deprecated `EMBERPATH_PASSWORD_RELAY=true` is set (see [signing in](#signing-in-and-re-authentication)). This joins the network of the [Oathweave container example](https://hivemagnus.com/guides/oathweave.md#run-it-on-its-own) and reads the `hive-router` client secret Oathweave generated. Emberpath sends that secret to Oathweave, so Oathweave must serve HTTPS here, with a certificate for the name `oathweave` (see its [TLS](https://github.com/HiveMagnus/Oathweave/blob/v2.8.0/apps/iam-core/README.md#tls) section); from 2.12.0 plain HTTP is refused, also on a loopback address. Put a certificate and key for the listeners in `tls/` as `server.crt` and `server.key`, and the CA certificate that signed Oathweave's certificate as `tls/oathweave-ca.crt`, all readable by uid 1000.

```bash
umask 077
cat > emberpath.env <<EOF
HIVE_AUTO_MIGRATE=true
HIVE_ROUTER_SECRET=$(openssl rand -hex 32)
HIVE_ROUTER_ADMIN_USERS=admin
HIVE_ROUTER_AUTH_MODE=iam-oidc
HIVE_IAM_INTERNAL_URL=https://oathweave:4200
HIVE_ROUTER_IAM_CA_CERT_PATH=/config/tls/oathweave-ca.crt
HIVE_ROUTER_IAM_CLIENT_SECRET=$(docker exec oathweave sed -n 's/^SEED_HIVE_ROUTER_CLIENT_SECRET=//p' /data/iam/initial-credentials.env)
API_HOST=0.0.0.0
ADMIN_HOST=0.0.0.0
TLS_CERT_PATH=/config/tls/server.crt
TLS_KEY_PATH=/config/tls/server.key
NODE_EXTRA_CA_CERTS=/config/tls/server.crt
EOF
docker run --rm --network oathweave -v emberpath-data:/data -v "$PWD/tls:/config/tls:ro" \
  --env-file emberpath.env ghcr.io/cheftaco/emberpath:2.14.1 check
docker run -d --name emberpath --network oathweave \
  -p 127.0.0.1:4020:4020 -p 127.0.0.1:9443:9443 -v emberpath-data:/data \
  -v "$PWD/tls:/config/tls:ro" --env-file emberpath.env ghcr.io/cheftaco/emberpath:2.14.1
```

Expected result: `check` validates configuration, TLS and Oathweave reachability and starts nothing. Once the container is healthy, `curl --cacert tls/server.crt https://localhost:4020/health` answers, with the OpenAI-compatible API at `https://localhost:4020/v1` and the administration API at `https://localhost:9443/api`. Emberpath has no web UI of its own: it is managed through its administration API, or through HiveXUI in the suite. Non-API paths on the administration listener serve a short page pointing to HiveXUI, or redirect there when `HIVEXUI_URL` is set. Browser sign-in also needs the `OATHWEAVE_ISSUER`, `OATHWEAVE_JWKS_URL` and `OATHWEAVE_USERINFO_URL` settings, which this example does not set and the README's [Oathweave browser sign-in](https://github.com/HiveMagnus/Emberpath/blob/v2.14.1/README.md#oathweave-browser-sign-in) section describes; without them a step-up answers `503 STEP_UP_UNAVAILABLE`. See the README for keys, public URLs and HiveMem.

## Source review

Reviewed 2026-11-06 against `main` commit `d5fbb8855a70223972f6e2981fb97f9b2b36ba9b`, documentation added after tag `v2.0.1`: [README](https://github.com/HiveMagnus/Emberpath/blob/d5fbb8855a70223972f6e2981fb97f9b2b36ba9b/README.md). The commands follow its container example and were run with throwaway containers, together with the Oathweave example, against the image the [2.0.1 release](https://github.com/HiveMagnus/Emberpath/releases/tag/v2.0.1) publishes, which Hive 2.0.0 and 2.0.1 installed; the release attaches no other files. Original attribution and migration history are preserved. License: Apache-2.0.

Release update, 2026-12-04: [Hive 3.25.0](https://github.com/HiveMagnus/Hive/releases/tag/v3.25.0). Adaptive routing scores eligible samples per provider. Console identity administration uses the signed-in person’s Oathweave token. [Tagged release notes](https://github.com/HiveMagnus/Emberpath/blob/v2.14.1/CHANGELOG.md).

Earlier release records for this guide are kept in the site repository's [emberpath release records](https://github.com/HiveMagnus/HiveMagnus/blob/main/docs/release-records/emberpath.md); what each Emberpath release changed is in its [changelog](https://github.com/HiveMagnus/Emberpath/blob/main/CHANGELOG.md).
