<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
    <img src="assets/logo.svg" alt="Memory Local · 메모리 로컬" width="340">
  </picture>
</p>

<h3 align="center">도구를 바꿔도, 하던 일 그대로.</h3>

<p align="center">
  Claude Code에서 시작하고 Codex에서 이어가세요. 반대도 됩니다.<br>
  이전 대화에서 지금 필요한 부분을 찾아 다음 질문에 붙여 줍니다.
</p>

<p align="center">
  <a href="README.md">English</a> · 한국어
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Node.js-22%2B-171717?logo=nodedotjs&amp;logoColor=white" alt="Node.js 22 이상">
  <img src="https://img.shields.io/badge/runtime%20dependencies-0-404040" alt="추가 실행 패키지 없음">
  <img src="https://img.shields.io/badge/search-local-595959" alt="로컬 검색">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-171717" alt="MIT 라이선스"></a>
</p>

<p align="center">
  <a href="#주요-기능">주요 기능</a> · <a href="#시작하기">시작하기</a> · <a href="#동작-방식">동작 방식</a> · <a href="#개발과-기여">개발과 기여</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/demo-ko-dark.svg">
    <img src="assets/screenshots/demo-ko-light.svg" alt="Claude Code에서 결제 중복 방지 작업을 마치고 Codex에 이어서 해 달라고 하자 남은 재시도 테스트가 전달되는 예시" width="1100">
  </picture>
</p>
<p align="center"><sub>가상 대화를 넣은 실제 CLI 데모 출력입니다. 마지막 줄은 Codex에 전달되는 대화 발췌문입니다.</sub></p>

---

Claude Code에서 결제 중복 방지 코드를 고치고 재시도 테스트만 남겨 뒀습니다. 같은 폴더에서 Codex를 열고 “그거 이어서 해줘”라고 하면, 어디까지 했는지 어떻게 알 수 있을까요?

**메모리 로컬**은 처음에 선택한 폴더에서 질문과 최종 답변을 저장합니다. 다음 질문을 보낼 때 관련된 대화를 찾아 짧게 붙여 줍니다. 도구를 옮길 때마다 진행 상황을 정리하거나 대화를 복사할 필요가 없습니다.

## 주요 기능

- **하던 일부터 이어서.**<br>
  “이어서 해볼래?”처럼 주어가 없는 요청에는 현재 프로젝트에서 최대 두 문답을 찾습니다. 도구를 여러 번 바꿔도 최근 진행 상황과 처음 시작한 작업을 함께 참고할 수 있습니다.

- **다른 프로젝트의 결정도 함께.**<br>
  “결제 재시도는 몇 번으로 정했지?”처럼 주제로 검색할 때는 핵심어가 두 개 이상 일치해야 다른 프로젝트의 대화를 자동으로 가져옵니다. 프로젝트를 직접 지정하면 한 단어로도 검색할 수 있습니다.

- **필요한 만큼만.**<br>
  질문에 따라 최대 세 문답을 발췌합니다. 현재 세션은 제외하고, 최근에 전달한 내용의 반복을 줄입니다. 관련 기록이 없으면 아무것도 붙이지 않습니다.

- **저장 범위는 직접 선택.**<br>
  예전 대화를 가져오거나 새 대화부터 시작하세요. 질문에 `[비공개]`를 붙이면 해당 문답의 검색과 저장을 모두 건너뜁니다.

## 시작하기

**Node.js 22 이상**이 필요합니다. 설치 전 데모는 임시 폴더에 가상 대화를 만들어 실제 훅을 실행합니다. 기존 설정과 대화 기록은 그대로 둡니다.

```sh
git clone https://github.com/YoonShinWoong/memory-local.git
cd memory-local
node memory-local.cjs demo
```

**선택한 프로젝트끼리 대화를 공유합니다.** 검색된 발췌문은 현재 사용하는 AI 서비스에 질문과 함께 전달됩니다. 두 서비스에 모두 공유할 수 있는 프로젝트만 선택하세요.

1. 터미널에서 `node memory-local.cjs`를 실행합니다.
2. **1번**으로 로컬 기록에서 프로젝트 목록을 찾거나 **2번**으로 경로를 입력합니다. 선택한 폴더의 하위 폴더도 포함됩니다. 목록을 확인하고 진행하세요. 과거 대화 가져오기는 따로 선택합니다.
3. 두 CLI를 다시 열고 `/hooks`에서 `UserPromptSubmit`과 `Stop`을 확인합니다. Node가 `~/.shared-memory/app/memory-local.cjs hook claude` 또는 `hook codex`를 실행하는지 검토한 뒤 Codex에서 두 훅을 신뢰로 지정하세요.
4. Claude Code에서 테스트 계획을 세워 달라고 요청합니다. 답변이 끝나면 같은 프로젝트에서 Codex 새 세션을 열고 “그거 이어서 해줘”라고 해보세요.

평소에는 별도 표시 없이 질문하면 됩니다. 검색 범위를 정하고 싶을 때는 다음처럼 쓸 수 있습니다.

| 질문 예시 | 동작 |
|---|---|
| 어제 하던 거 계속하자 | 이 컴퓨터의 현지 날짜 기준으로 어제 대화 검색 |
| 클코에서 하던 거 마저 해줘 | Claude Code의 대화 중 현재 프로젝트 우선 |
| `[기억:현재] 배포 절차는?` | 현재 프로젝트만 검색 |
| `[기억:shop] 결제 방식은?` | shop 프로젝트만 검색 |
| 새 주제, 로그인 페이지를 만들자 | 이전 기록을 불러오지 않고 새 문답은 저장 |
| `[비공개] 이 오류를 설명해 줘` | 이번 문답의 검색과 저장 생략 |

### 기존 설치 업데이트

저장소를 내려받은 폴더에서 아래 명령을 실행한 뒤 두 CLI를 다시 열고 `/hooks`를 확인하세요.

```sh
git pull --ff-only
node memory-local.cjs install
```

이전 버전에서 빠진 Codex 대화를 가져오려면 `node memory-local.cjs import`를 실행하고 대상 프로젝트를 확인하세요. 원본 기록이 있으면 경로가 없는 기존 문답의 작업 폴더도 복구합니다.

## 동작 방식

```mermaid
flowchart LR
    C[Claude Code] --> P[UserPromptSubmit]
    X[Codex] --> P
    P --> R[로컬 검색]
    D[(선택한 프로젝트 기록)] --> R
    R --> M[질문과 관련 발췌문]
    M --> A[현재 사용 중인 도구]
    A --> S[Stop]
    S -->|질문과 최종 답변| D
```

[Claude Code](https://code.claude.com/docs/en/hooks)와 [Codex](https://developers.openai.com/codex/hooks/)의 공식 훅을 사용합니다. 검색을 위해 별도의 모델을 호출하지 않습니다. 원래 대화를 직접 찾아 다시 열고 싶다면 [에이두](https://github.com/YoonShinWoong/aidoo)도 함께 쓸 수 있습니다. 두 도구는 각각 독립적으로 동작합니다.

### 내 데이터

스크립트 자체에는 네트워크 통신이나 사용 통계 수집 기능이 없습니다. 현재 사용하는 CLI가 모델에 요청을 보내거나 기록을 남길 때 발췌문도 포함될 수 있습니다. 과거 대화는 참고용 인용문으로 전달됩니다. 이전 결정이 지금도 유효한지는 현재 코드와 대조해 확인하세요.

| `~/.shared-memory/` 아래 경로 | 저장 내용 |
|---|---|
| `config.json` | 선택한 폴더와 로컬 복호화 키 |
| `local-records/` | 암호화한 문답, 작업 경로, 이어받은 문답의 식별자와 검색 색인 |
| `pending/` | 답변을 기다리는 암호화된 질문 |
| `app/` | 설치된 스크립트 사본 |

하위 폴더를 별도로 연결하면 그전에 상위 프로젝트에서 수집한 하위 폴더의 문답은 상위 프로젝트 검색에서 빠집니다. 하위 연결을 해제한 후에도 같은 규칙이 적용됩니다. 이때 작업 경로가 없는 구버전 문답도 상위 프로젝트에서 숨깁니다. `status`에서 제외 건수를 확인할 수 있습니다.

키도 같은 계정에 저장하므로 해당 계정에 접근할 수 있는 프로그램은 기록을 읽을 수 있습니다. 이 폴더를 공유하거나 버전 관리에 넣지 마세요. 자세한 내용은 [보안과 삭제 절차](SECURITY.md)를 참고하세요.

### 현재 지원 범위

- **한 컴퓨터의 로컬 CLI.** 웹이나 클라우드에서만 실행되는 대화에는 로컬 훅이 적용되지 않습니다. 선택한 경로 밖의 Git 워크트리는 따로 연결하세요.
- **키워드와 최근 작업을 기준으로 검색.** 같은 대화에서 바로 이어진 “아니, 5분으로 줄이자” 같은 짧은 정정은 새 값과 원래 질문을 함께 전달합니다. 표현이 크게 다르거나 주제가 바뀌면 정정을 놓칠 수 있습니다. 폴더를 옮기거나 기록 형식이 달라지면 가져오기가 누락될 수 있습니다. 질문과 답변은 각각 최대 12,000자로 제한합니다.
- **비공개 표시의 범위.** 원래 CLI에는 기록이 남을 수 있습니다. 일부 비밀값을 걸러내지만 모든 민감한 내용을 찾을 수는 없습니다. 이미 다른 답변에 인용된 내용도 남을 수 있습니다.
- **검증 환경.** macOS, Windows, Ubuntu에서 Node.js 22와 24로 가상 대화를 이용한 [자동 검사](https://github.com/YoonShinWoong/memory-local/actions/workflows/ci.yml)를 실행합니다. Linux에서는 Claude Code 2.1.353과 Codex 0.179.0을 로컬 모의 API에 연결해 양방향 전달을 확인했습니다. 실제 모델 응답과 macOS·Windows에서 두 CLI를 직접 오가는 과정은 추가 확인이 필요합니다. WSL에서는 두 CLI와 이 스크립트를 같은 배포판에서 실행하세요.

<details>
<summary>관리 명령과 설정 파일, 제거 방법</summary>

다운로드한 스크립트가 있는 폴더나 설치된 `~/.shared-memory/app`에서 실행하세요. 한국어를 지정하려면 macOS·Linux에서 `export MEMORY_LOCAL_LANG=ko`, Windows PowerShell에서 `$env:MEMORY_LOCAL_LANG="ko"`를 먼저 실행하세요.

| `node memory-local.cjs` 뒤에 붙이는 명령 | 동작 |
|---|---|
| `status` | 연결된 폴더, 저장 건수와 훅 등록 상태 확인 |
| `add ./frontend ./api` | 목록을 검토한 뒤 폴더 추가 |
| `search "재시도"` | 직접 검색. 검색어를 생략하면 최근 대화 표시 |
| `import shop` | 확인 후 shop의 이전 대화 가져오기 |
| `remove shop` | 연결 해제. 기존 기록은 보존 |
| `install` | 현재 파일로 설치본 갱신 또는 훅 복구 |
| `uninstall` | 이 도구의 훅만 제거. 두 CLI를 다시 시작해야 적용 |

기존 `~/.claude/settings.json`과 `~/.codex/hooks.json`은 변경 전에 백업합니다. `CLAUDE_CONFIG_DIR`과 `CODEX_HOME`에 별도 절대 경로를 지정했다면 해당 경로를 따릅니다. 가져오기에서는 Claude Code의 `projects`, Codex의 `sessions` 및 `archived_sessions` 아래 지원하는 JSONL을 읽습니다. 완전히 제거하려면 [기록 삭제 절차](SECURITY.md#retention-and-deletion)를 확인하세요.

</details>

## 개발과 기여

```sh
npm run check     # CLI 문법 확인
npm test          # 임시 프로필로 자동 테스트
npm run demo      # 가상 대화로 동작 확인
npm run docs      # 한영 README 미리보기 다시 생성
```

별도 패키지 설치나 AI 계정 없이 실행됩니다. 저장소의 `.tool-versions`는 Node.js 22.22.1을 지정합니다.

```text
memory-local.cjs   CLI, 훅 등록, 대화 가져오기와 로컬 검색
assets/            테마별 로고와 터미널 미리보기
scripts/           문서용 이미지 생성
test/              검색, 개인정보 처리와 설치 테스트
```

[기여 안내](CONTRIBUTING.md)를 참고해 주세요. 이슈와 테스트에는 가상 데이터를 사용하세요. 이 프로젝트는 Anthropic 및 OpenAI와 독립적으로 개발되었습니다.

## 라이선스

[MIT](LICENSE).
