# WorkGrid

> 일정과 프로젝트를 빠르게 기록하고 월간 흐름까지 한 화면에서 확인하는 로컬 우선 개인 플래너

<p align="center">
  <img src="https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white" alt="HTML5">
  <img src="https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css&logoColor=white" alt="CSS3">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=111" alt="JavaScript">
  <img src="https://img.shields.io/badge/Python_3-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python 3">
  <img src="https://img.shields.io/badge/SQLite-003B57?style=flat-square&logo=sqlite&logoColor=white" alt="SQLite">
  <img src="https://img.shields.io/badge/Local--first-2F855A?style=flat-square" alt="Local-first">
</p>

WorkGrid는 개인 일정과 프로젝트 일정을 한곳에서 관리하기 위해 만든 반응형 웹 플래너입니다. 빠른 입력, 일정 목록, 월간 달력을 나란히 배치해 기록과 확인 사이의 이동을 줄였고, 모든 데이터는 외부 서비스가 아닌 사용자 PC의 SQLite에 저장합니다.

<p align="center">
  <img src="docs/images/workgrid-overview.png" alt="WorkGrid 일정 화면" width="80%">
</p>

### 주요 기능

- 빠른 입력과 월간 달력을 함께 보는 가변 분할 화면
- 개인·프로젝트 일정을 아우르는 분류, 필터 및 통합 검색
- 매일·매주·매월 반복 일정의 회차별 독립 완료 처리
- 프로젝트별 일정 연결과 상태·기간·진행률 관리
- 대한민국 법정공휴일과 대체공휴일 자동 표시

### 실행

**바로 쓰기** — https://jongseoim.github.io/workgrid/ 에서 설치 없이 사용할 수 있습니다. 이때 일정은 사용하는 브라우저에만 저장됩니다.

**내 PC에서 실행** — Python 3만 준비하면 됩니다.

**Windows** — `scripts/Start-WorkGrid.cmd`를 실행하거나:

```powershell
python backend/server.py
```

**macOS · Linux**

```bash
python3 backend/server.py
```

브라우저에서 [http://127.0.0.1:5055](http://127.0.0.1:5055)를 엽니다. 첫 실행 시 `data/workgrid.sqlite3`가 자동 생성됩니다.

### 프로젝트 구조

```text
workgrid/
├── index.html           # GitHub Pages에서 app/으로 이동
├── app/                 # 화면, 스타일, 클라이언트 로직
├── backend/             # 정적 파일·상태 API·SQLite 서버
├── docs/                # README용 화면 이미지
├── scripts/             # Windows 실행 스크립트
└── tests/               # 서버·프런트엔드 계약 테스트
```

### 테스트

```bash
python -m unittest discover -s tests -v
node --check app/app.js
```

서버 CRUD와 SQLite 영속성, 정적 파일 접근 제어, 반복 일정의 회차별 완료 상태, 공휴일 표시, 반응형 화면 계약을 포함한 21개 테스트를 제공합니다.

### 데이터 보호

서버는 기본적으로 `127.0.0.1`에서만 열리며 앱 화면 파일만 제공합니다. 실제 일정 데이터, SQLite DB, 로그, 환경 변수, JSON 백업 파일은 `.gitignore`로 저장소에서 제외합니다.

서버 없이 열면(GitHub Pages) 일정은 그 브라우저의 localStorage에만 저장되어 다른 기기와 공유되지 않고, 브라우저 데이터를 지우면 사라집니다. 필요하면 백업으로 JSON 파일을 내려받아 둡니다.

---

© 2026 JongSeoIm. All rights reserved. 자세한 내용은 [LICENSE](LICENSE)를 참고하세요.
