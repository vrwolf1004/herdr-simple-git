# TODO

소스와 기존 문서를 대조해 확인한 개선 항목입니다. 저장소 운영 정책이나 동작을 바꾸는 항목은 구현 전에 범위를 확정합니다.

## 안정성 및 정확성

- [x] **commit 변경 파일 수를 Git porcelain 형식에 맞게 계산** (`src/core/gitstatus.py`: `-z` 로 읽어 rename 은 한 항목, 줄바꿈이 든 경로도 안전. `tests/test_gitstatus.py`)
  - `src/extend/index.py`의 줄 수 기반 집계는 rename/copy 상태에서 파일 수를 잘못 표시할 수 있다. NUL 구분 출력 등을 파싱하고 rename/copy 회귀 테스트를 추가한다.
- [x] **브랜치 상태 파싱 보강** (detached HEAD, 커밋 없는 저장소, upstream 표기를 `gitstatus.parse_branch`에서 구분. 테스트 추가)
  - `src/extend/dock.py`가 branch 헤더를 구분자와 공백으로 나눠 detached HEAD나 특수 문자가 포함된 이름을 정확히 처리하지 못할 수 있다. detached HEAD와 공백 포함 upstream/브랜치 테스트를 추가한다.
- [x] **저장소 스캔 지연이 UI 입력을 막지 않도록 개선** (`RepoScanner`가 백그라운드에서 스캔하고 입력 루프는 마지막 결과를 씀. 진행 상태 표시는 아직 없음)
  - 각 저장소에서 동기 `git status`를 수행하고 명령별 대기 상한이 있어 저장소가 많거나 느린 네트워크 파일시스템이면 갱신이 지연된다. 백그라운드 스캔과 마지막 결과 유지, 진행 상태 표시를 검토한다.

## 기능

- [x] **하위 폴더 저장소 검색 지원 여부 결정** (결정: 지정 폴더 바로 아래만 본다. 중첩 저장소는 그 폴더를 지정해서 본다. 재귀 검색은 느리고 목록이 길어져서 지금은 넣지 않는다.)
  - 현재 저장소 탐색은 지정 폴더의 바로 아래만 확인한다. 모노레포/중첩 폴더 지원이 필요한지 확인하고, 필요하면 재귀 깊이 또는 패턴 설정을 추가한다.
- [x] **원격보다 뒤처진 상태 표시 여부 결정** (결정: 네트워크에 접속하지 않는 기본 동작을 유지한다. fetch 는 나중에 설정 항목으로 따로 검토한다.)
  - 현재 dock은 변경 사항과 push 대기만 표시하며 원격보다 뒤처진 커밋은 보여 주지 않는다. 기본 네트워크 비접속 동작을 유지하면서 선택적 fetch 또는 마지막 fetch 기준 표시를 검토한다.
- [x] **upstream 없는 저장소의 push 안내** (upstream 이 없으면 `git push -u origin <브랜치>` 안내, detached HEAD 는 따로 안내)
  - `push`가 먼저 `@{u}`를 조회하므로 upstream이 설정되지 않은 저장소에서는 사용자가 다음에 할 일을 알기 어려울 수 있다. 상황을 구분해 원격/브랜치 설정 안내를 제공하고 테스트한다.

## 실행 확인에서 찾은 개선점 (2026-10-21)

- [x] **dock start 가 heartbeat 만 보고 일찍 끝남** (pane 존재 확인 추가. `PaneAliveTest`) (`cmd_start`, `recently("heartbeat")`): radio 와 같은 문제다. pane 존재 확인을 추가한다.
- [x] **저장소 스캔 진행 표시**: 스캔 중이면 목록 위에 `dock.scanning` 줄을 보여 준다. 근거: `RepoScanner.is_scanning` (`src/extend/dock.py` 의 `RepoScanner`), `build_screen(scanning=)` (`dock.py:312`), 테스트 `tests/test_scan_status.py` (`ScanningFlagTest`, `ScanScreenTest`). 깜박임과 줄 폭은 아래 결정 필요 절에서 따로 본다.

## 결정 필요 (2026-12-11)

- [x] **스캔 표시 깜박임**: 결정(2026-12-11): 스캔이 1초(`SCAN_SHOW_AFTER_SECONDS`, `src/extend/dock.py`)를 넘길 때만 `dock.scanning` 줄을 띄운다. 근거: `RepoScanner.is_scanning` 과 테스트 `tests/test_scan_status.py` 의 `ScanDelayTest` (짧은 스캔은 숨김, 1초 넘으면 표시). 실제 화면에서 깜박임이 사라졌는지는 아직 보지 않았다.
  - 확인 방법: 저장소를 여러 개 둔 폴더에서 herdr 를 띄우고 5초 간격으로 줄이 깜박이는지 본다.
- [ ] **스캔 표시 줄 폭**: 한국어, 일본어, 러시아어, 독일어 문구(`dock.scanning`)가 상자 안에서 넘치거나 테두리가 맞지 않는지 확인 필요.
  - 확인 방법: 각 언어로 바꾼 뒤 herdr 에서 상자 테두리가 맞는지 본다 (`display_width` 는 `src/extend/dock.py:223` 에서 한글과 CJK 를 2칸으로 센다).

## 2x2 배치 공용화 (현재 상태 정리, 동작 변경 없음, 2026-12-11)

- [ ] **2x2 배치 함수 중복**
  - 중복 위치: `ensure_intro` (`src/extend/dock.py:351`), `keep_at_bottom` (`src/extend/dock.py:385`), `is_sidebar` (`src/extend/dock.py:342`), `workspace_panes` (`src/extend/dock.py:346`).
  - `grid_split` 은 복사본이 아니다. `dock.grid_split` 을 호출한다 (`src/extend/dock.py:363`, 원본 `herdr-dock-grid/src/dockgrid_core/dock_layout.py:420`).
  - 원본과 다른 점:
    - `is_sidebar` 의 접두사를 문자열로 직접 쓴다 (`dock.py:343`). timekit·stockpulse·feedbag 은 `SIDEBAR_TOKEN_PREFIX` 상수를 쓴다.
    - `keep_at_bottom` 은 반환값이 없고 실패를 무시한다 (`dock.py:385-393`). timekit 은 bool 을 반환하고 실패를 던진다.
    - `keep_at_bottom` 의 workspace id 는 상태 파일에서 읽는다 (`dock.py:386`). radio·timekit·feedbag 은 인자로 받는다.
  - 공용화 시 주의점:
    - `dock_layout.grid_split` 에는 `--no-focus` 가 없다 (`dock_layout.py:439`). stockpulse 만 쓴다 (`herdr-stockpulse/src/extend/stockpulse.py:133`). 공용화 전에 포커스 동작을 정한다.
    - `keep_at_bottom` 호출부(`dock.py:576`)는 상태 파일 없이 호출되면 아무 일도 하지 않는다. 인자 방식으로 바꾸면 호출부도 함께 바꾼다.
  - 실행 확인은 하지 않았다.
