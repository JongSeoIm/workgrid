# WorkGrid

일정·프로젝트·가계부를 한 화면에서 관리하는 로컬 우선 생산성 플래너입니다.

> 개인 데이터를 외부 서비스로 전송하지 않고, 사용자의 PC에 생성되는 SQLite 데이터베이스에 저장합니다.

**진행 기간** 2026.07<br>
**핵심 기술** HTML · CSS · JavaScript · Python · SQLite<br>
**데이터 저장** Local SQLite · JSON Backup

## 프로젝트 소개

일정, 프로젝트 진행 상황, 수입·지출 기록이 서로 다른 도구에 흩어지면 하루의 우선순위와 전체 흐름을 파악하기 어렵습니다. WorkGrid는 캘린더와 프로젝트, 가계부, 메모를 하나의 반응형 화면에 통합해 개인의 계획과 기록을 함께 관리할 수 있도록 만든 로컬 플래너입니다.

프런트엔드는 별도 프레임워크 없이 HTML·CSS·JavaScript로 구현했고, Python 표준 라이브러리 기반 HTTP 서버가 상태 API와 정적 파일을 제공합니다. 모든 상태는 로컬 SQLite에 저장되며 JSON 백업·복원을 지원합니다.

### 주요 기능

- 월간·목록·보드 형태의 일정 조회
- 일정 유형, 우선순위, 반복, 마일스톤 및 프로젝트 연결
- 프로젝트 목표·상태·마감일·진행률 관리
- 수입·지출·예산 기록과 카테고리별 분석
- 빠른 메모 및 저장 상태 표시
- 일정·프로젝트·태그 통합 검색
- JSON 기반 전체 데이터 백업·복원
- 데스크톱과 모바일 반응형 레이아웃

## 시연 화면

### 데스크톱

<p align="center">
  <img src="docs/images/workgrid-desktop.png" alt="WorkGrid 데스크톱 캘린더 화면" width="100%">
</p>

### 모바일

<p align="center">
  <img src="docs/images/workgrid-mobile.png" alt="WorkGrid 모바일 일정 화면" width="390">
</p>

## 시스템 아키텍처

<p align="center">
  <img src="docs/architecture.svg" alt="WorkGrid 시스템 아키텍처 및 상태 동기화 흐름" width="100%">
</p>

1. 사용자가 웹 화면에서 일정·프로젝트·가계부·메모를 변경합니다.
2. JavaScript가 화면 상태를 갱신하고 `PUT /api/state`로 전체 상태를 전달합니다.
3. Python 서버가 요청 크기와 JSON 데이터 구조를 검증합니다.
4. 검증된 상태를 SQLite의 단일 애플리케이션 상태로 저장합니다.
5. 앱을 다시 열면 `GET /api/state`로 저장된 상태를 불러와 화면을 복원합니다.

## 데이터 구조

| 상태 | 내용 |
| --- | --- |
| `schedules` | 일정, 반복, 우선순위, 완료 여부, 프로젝트 연결 |
| `projects` | 프로젝트 목표, 상태, 마감일, 색상 |
| `ledgerEntries` | 수입·지출 금액, 카테고리, 메모, 고정 항목 |
| `ledgerBudget` | 월간 예산 |
| `memo` | 빠른 메모 |

## 로컬 데이터 보호

- 서버는 기본적으로 `127.0.0.1`에서만 실행됩니다.
- 공개 허용 목록에 등록된 HTML·CSS·JavaScript·아이콘만 제공합니다.
- SQLite DB, 서버 코드, 테스트 및 내부 파일은 HTTP로 접근할 수 없습니다.
- DB·로그·환경변수·백업 파일은 `.gitignore`를 통해 저장소에서 제외합니다.
- 백업 파일은 사용자가 직접 내려받고 복원할 때만 읽습니다.

## 기술 스택

| 영역 | 기술 |
| --- | --- |
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Python, `http.server` |
| Database | SQLite |
| Test | `unittest`, Node.js syntax check, Playwright QA |
| Design | Responsive Web, CSS Grid |

## 프로젝트 구조

```text
WorkGrid/
├── assets/                 # WorkGrid 아이콘
├── docs/                   # 아키텍처 및 시연 이미지
├── qa/                     # E2E QA 스크립트와 검증 자료
├── tests/                  # 프런트 계약 및 서버 테스트
├── app.js                  # 일정·프로젝트·가계부 상태와 UI 로직
├── index.html              # 애플리케이션 화면 구조
├── server.py               # 정적 파일·상태 API·SQLite 서버
├── styles.css              # 데스크톱·모바일 반응형 스타일
├── Start-WorkGrid.cmd      # Windows 실행 도구
└── Start-WorkGrid.ps1
```

## 실행 방법

Python 3만 있으면 별도의 패키지 설치 없이 실행할 수 있습니다.

### Windows

`Start-WorkGrid.cmd`를 실행하거나 다음 명령을 사용합니다.

```powershell
python server.py
```

### macOS·Linux

```bash
python3 server.py
```

브라우저에서 [http://127.0.0.1:5055](http://127.0.0.1:5055)로 접속합니다. 최초 실행 시 `data/workgrid.sqlite3`가 자동으로 생성됩니다.

## 테스트

```bash
python -m unittest discover -s tests -v
```

현재 일정 CRUD, 백업·복원 연결, 반복 일정 식별자, 상태 유효성 검사, SQLite 저장·복원, 정적 파일 접근 제어를 포함한 10개 테스트를 제공합니다.

## 공개 저장소 정책

다음 항목은 개인정보 보호와 실행 환경 분리를 위해 저장소에 포함하지 않습니다.

- 실제 일정·프로젝트·가계부·메모 데이터
- SQLite DB와 런타임 로그
- 사용자가 내려받은 JSON 백업 파일
- `.env` 및 로컬 환경 설정
- Python 캐시와 테스트 실행 산출물
