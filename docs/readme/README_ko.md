<div align="center">

[English](../../README.md) · **한국어**

# secretscan: API 키 유출 막기

### 마스킹된 결과와 pre-commit 모드를 갖춘 시크릿 스캐너. 한 줄 실행, 의존성 0.

**봇보다 먼저 키를 찾으세요.**

[![CI](https://github.com/6to90/secretscan/actions/workflows/ci.yml/badge.svg)](https://github.com/6to90/secretscan/actions/workflows/ci.yml)
[![GitHub stars](https://img.shields.io/github/stars/6to90/secretscan?style=flat-square&logo=github)](https://github.com/6to90/secretscan/stargazers)
[![MIT license](https://img.shields.io/badge/license-MIT-f4c430?style=flat-square)](LICENSE)
![dependencies: 0](https://img.shields.io/badge/dependencies-0-brightgreen?style=flat-square)
![node 18+](https://img.shields.io/badge/node-%E2%89%A518-339933?style=flat-square)

**[Source](https://github.com/6to90/secretscan) · [Issues](https://github.com/6to90/secretscan/issues) · [LLM Community](https://www.llm-community.com/board/showcase)**

[빠른 시작](#빠른-시작) · [실제 실행 결과](#실제-실행-결과) · [동작 방식](#동작-방식) · [무엇을 점검하나요](#무엇을-점검하나요) · [자주 묻는 질문](#자주-묻는-질문) · [문서](#문서)

<code>npx github:6to90/secretscan</code>

</div>

> [!IMPORTANT]
> secretscan은(는) [6to90/secretscan](https://github.com/6to90/secretscan)에서만 받으세요. `npx github:6to90/secretscan`로 실행하며, 의존성이 0이라 다른 것을 설치하지 않습니다. 이름이 비슷한 패키지나 복사된 README는 공식 배포를 뜻하지 않습니다.

<div align="center">

<br />

<img src="../assets/demo.svg" alt="secretscan terminal output from a real run" width="900" />

<br /><br />

</div>

---

AI와 코딩하다 보면 "일단 테스트만" 하려고 키를 파일에 붙여넣고 잊어버리기 쉽습니다. 봇은 몇 분 안에 GitHub에서 새 키를 긁어 갑니다. secretscan은 작업 폴더나 커밋하려는 내용에서 AWS, GitHub, Stripe, Groq, Anthropic, OpenAI 등의 키를 찾습니다.

결과는 마스킹되어, 전체 키가 터미널이나 CI 로그에 남지 않습니다.

## 빠른 시작

Needs [Node.js 18+](https://nodejs.org/). Nothing to install: `npx` fetches it from GitHub and runs it.

```bash
npx github:6to90/secretscan              # scan the current folder
npx github:6to90/secretscan --staged     # scan only what the next commit contains
npx github:6to90/secretscan --json       # for scripts
```

### 커밋 시점에 막기

```bash
# .git/hooks/pre-commit  (chmod +x)
npx --yes github:6to90/secretscan --staged || exit 1
```

`--staged`는 git 인덱스를 스캔하므로, 커밋에 실제로 들어갈 내용을 그대로 검사합니다.

## 실제 실행 결과

<table>
<tbody>
<tr>
<td>
<h3>마스킹된 유출 탐지</h3>
<p>가짜 시크릿 3개를 심어 둔 데모 프로젝트입니다. 파일과 줄 번호로 보고되고, 전체 값은 출력되지 않습니다.</p>
</td>
</tr>
<tr>
<td>
<h3>pre-commit 모드</h3>
<p>`--staged`는 git 인덱스를 검사하므로, 스테이징한 뒤 작업 파일에서 지운 키도 커밋 전에 잡아냅니다.</p>
</td>
</tr>
<tr>
<td>
<h3>빈틈을 숨기지 않기</h3>
<p>읽을 수 없는 파일은 조용히 "깨끗함"으로 넘기지 않고 보고합니다(종료 코드 2).</p>
</td>
</tr>
</tbody>
</table>

## 동작 방식

secretscan은 폴더를 순회하며(`node_modules`, `.git`, 빌드 결과물, 바이너리, 1MB 초과 파일은 건너뜀) 각 줄을 키 형식 규칙과 대조하고 마스킹된 미리보기를 출력합니다. 더 구체적인 규칙이 일반 규칙보다 우선하므로, Anthropic 키가 OpenAI 키로 중복 보고되지 않습니다.

## 무엇을 점검하나요

- AWS 액세스 키, GitHub 토큰(클래식·세분화), Slack 토큰, Stripe live 키
- Google, Groq, Anthropic, OpenAI API 키와 npm, SendGrid, Twilio 키
- 개인키 블록(RSA, EC, OpenSSH, PGP)과 64자리 hex 암호화폐 개인키
- 실제 비밀번호가 든 DB URL(`user:password@` 같은 자리표시자는 무시)
- 알려진 오탐은 해당 줄에 `secretscan:ignore`를 붙이면 건너뜁니다.

### 종료 코드

`0` 깨끗함 · `1` 시크릿 발견 · `2` 오류 또는 읽을 수 없는 파일.

### 한계

패턴 기반이라 모르는 키 형식은 놓치고 테스트 값이 오탐될 수 있습니다. 작업 폴더 또는 인덱스만 보며 히스토리는 보지 않습니다.

## 자주 묻는 질문

<details>
<summary><strong>키를 찾았습니다. 이제 어떻게 하나요?</strong></summary>

먼저 키를 폐기(rotate)하고, 그다음 코드와 git 히스토리에서 지우세요. 최신 커밋에서만 지워도 이미 푸시된 키는 안전해지지 않습니다.

</details>

<details>
<summary><strong>git 히스토리도 스캔하나요?</strong></summary>

아니요. 작업 폴더, 또는 `--staged`일 때는 인덱스만 봅니다. 히스토리는 gitleaks 같은 전용 도구를 쓰세요.

</details>

<details>
<summary><strong>내 시크릿이 출력되나요?</strong></summary>

아니요. 출력은 마스킹됩니다(예: `AKIA…OP`).

</details>

## 문서

- [소스](../../secretscan.mjs): 빌드 단계 없는 단일 파일.
- [테스트](../../secretscan.test.mjs): `npm test` (CI에서 Node 18, 20, 22).
- [CI 워크플로](../../.github/workflows/ci.yml)
- [보안 정책](../../SECURITY.md)

## 커뮤니티 & 지원

- **버그, 오탐, 아이디어**: [GitHub 이슈 열기](https://github.com/6to90/secretscan/issues)
- **토론**: [LLM 커뮤니티](https://www.llm-community.com/board/showcase)에도 글을 올립니다
- **배포 사고를 막아 줬다면 저장소에 스타를 눌러 주세요.**

## 출시 전 점검 도구 모음

| 도구 | 잡아내는 것 |
|---|---|
| [launchcheck](https://github.com/6to90/launchcheck) | 빠진 보안 헤더, SEO 태그, 만료되는 TLS, 깨진 링크 |
| [envcheck](https://github.com/6to90/envcheck) | `.env.example`에 빠진, 코드가 쓰는 환경변수 |
| [licensecheck](https://github.com/6to90/licensecheck) | `node_modules`에 숨은 GPL/AGPL·불명 라이선스 |

## 기여하기

오탐이나 빠진 패턴을 찾으셨나요? 공유할 수 있는 가장 작은 예시와 함께 [이슈를 열어](https://github.com/6to90/secretscan/issues) 주시거나 [풀 리퀘스트](https://github.com/6to90/secretscan/pulls)를 보내 주세요.

개발 환경은 [CONTRIBUTING.md](../../CONTRIBUTING.md)를 보세요. 테스트는 `npm test`로 실행합니다.

## 면책

secretscan은(는) 직접 소유했거나 점검 권한이 있는 프로젝트와 사이트에만 사용하세요. 결과는 휴리스틱이며 보안 감사나 법률 자문이 아니고, 어떠한 보증도 제공하지 않습니다.

## 라이선스

[MIT](../../LICENSE)

secretscan은(는) 의존성이 0이라 별도로 표기할 서드파티 코드가 없습니다.
