# herdr-simple-git

[English](README.md) | [**한국어**](README.ko.md)

지원 언어: 영어 · 한국어 · 러시아어 · 프랑스어 · 스페인어 · 독일어 · 일본어

설정한 저장소에서 `git pull`, `git commit`, `git push`를 herdr 안에서 AI 없이 실행합니다.

## 대시보드 디자인

Agents 사이드바:

```text
◐ 3 repos
```

Dock pane:

```text
╭────────────────────────────────────────────────────────╮
│              🐺  herdr-simple-git  🌕                  │
├────────────────────────────────────────────────────────┤
│ 폴더: C:\work\app                                      │
│ herdr-talk               main           변경 없음      │
│ herdr-timekit            main           변경 1개       │
│ herdr-simple-git         main           push 전 1개    │
├────────────────────────────────────────────────────────┤
│                                  Ctrl+H 도움말         │
╰────────────────────────────────────────────────────────╯
```

`Ctrl+H`를 누르면 도움말 팝업이 뜹니다. `Esc`를 누르면 닫힙니다. 팝업에는 폴더 경로, 번호 + `u`(pull), Enter, `t`(테마), `l`(언어)이 나옵니다.

선택 기능인 dock 에이전트는 지정한 폴더 바로 아래의 저장소와 로컬 변경사항, 로컬에 기록된 upstream보다 앞선 커밋을 보여 줍니다. 원격에서 fetch하지는 않습니다.
Dock을 시작할 때 기존 pane을 확인해 재사용하고, 사용할 수 없으면 빈 pane을 고르거나 새 pane을 만듭니다. 저장소 스캔은 백그라운드에서 수행하며 `git status --porcelain=v1 -b -z`를 파싱해 공백·따옴표·줄바꿈이 든 경로도 처리합니다.

### 키

| 키 | 기능 |
| --- | --- |
| 폴더 경로 + Enter | 하위 폴더를 저장소로 쓸 폴더 선택 |
| 번호 + Enter | 저장소 선택 |
| `u` + Enter | 선택한 저장소 pull (`--ff-only`) |
| Enter | 바로 갱신 |
| `t` + Enter | 다음 테마: 형광 녹색 → 호박색 → 터미널 기본색 (저장됨) |
| `l` + Enter | 다음 언어: 시스템 → en → ko → ru → fr → es → de → ja → 시스템 (저장됨) |
| `Ctrl+H` | 도움말 팝업 열기 (Windows, 입력 줄이 비어 있을 때) |
| `Esc` | 도움말 팝업 닫기. 팝업이 없으면 고른 저장소를 풉니다 |
| `Ctrl+Q` | 호스트 종료 (`y` 확인 후). `Ctrl+C` 로는 종료하지 않습니다 |

herdr-app 창(GUI)에서는 Ctrl+Q 나 제목줄의 ✕ 버튼이 같은 "Close this window?" 확인 창을 띄웁니다. Esc 는 열린 저장소 모달만 닫고 창은 닫지 않습니다.

## 운영체제별 안내

| OS | 독 액션 | Git 액션 (update, commit, push, all) |
| --- | --- | --- |
| Windows | `python`, 액션 ID 끝에 `-windows` | `python` |
| Linux, macOS | `python3` | `python` (매니페스트 선언대로, Linux와 macOS에서는 미검증) |

독은 Windows에서만 키를 직접 읽으므로 Ctrl+H 와 Ctrl+Q 는 Windows 콘솔에서만 동작합니다. Linux와 macOS에서는 줄 단위로 입력을 받으므로 이 키들이 동작하지 않습니다. Windows에서는 Ctrl+C 로 독이 멈추지 않습니다. Linux와 macOS에서는 Ctrl+C 가 호스트를 멈춥니다 (코드 확인, 실제 터미널에서는 미검증). 코드가 Cmd 를 쓰지 않으므로 macOS 의 Cmd 단축키는 지원하지 않습니다(실제 Mac 에서 미검증). herdr-app 창의 키는 herdr-app 이 전달하며, macOS 에서의 동작은 미검증입니다.

## 설치

```sh
herdr plugin install vrwolf1004/herdr-simple-git
```

## 액션

| 액션 | 기능 |
| --- | --- |
| `herdr-simple-git.update` | `git pull --ff-only` 실행 |
| `herdr-simple-git.commit` | 변경사항을 모두 스테이징하고 커밋 |
| `herdr-simple-git.push` | `git push` 실행 |
| `herdr-simple-git.all` | 업데이트, 커밋, 푸시를 순서대로 실행하고 실패 시 중단 |
| `dock-start` / `dock-stop` | 저장소 dock 에이전트 표시 또는 숨기기 |

Windows에서는 dock 액션 ID 뒤에 `-windows`를 붙입니다. Git 액션 전에 저장소 경로를 설정하세요. `update`에는 현재 브랜치의 upstream이 필요합니다. 자세한 방법은 [사용법](docs/usage.ko.md)을 참고하세요.
`push` 대상 브랜치에 upstream이 없으면 `git push -u origin <branch>` 설정 명령을 안내하고 push하지 않습니다.

## 요구 사항

- herdr 0.9.0 이상
- Python 3.10 이상
- `PATH`에 Git이 있어야 함
- 기존 Git 저장소 (`update`에는 upstream 브랜치 필요)

## 문서

- [사용법 (한국어)](docs/usage.ko.md)
- [Usage (English)](docs/usage.md)
- [설정](docs/setup.md)
- [액션](docs/actions.md)
- [구조](docs/architecture.md)
- [Dock 에이전트](docs/dock.md)
- [문제 해결](docs/troubleshooting.md)
- [개발](docs/development.md)
- [할 일](docs/todo.md)

## 프로젝트 응원하기

프로젝트가 도움이 되셨다면 커피 한 잔으로 개발을 응원해 주세요.

[![Ko-fi에서 응원하기](https://img.shields.io/badge/Ko--fi-%EC%9D%91%EC%9B%90%ED%95%98%EA%B8%B0-FF5E5B?style=for-the-badge&logo=buymeacoffee&logoColor=white)](https://ko-fi.com/dev_ohyt)
