<h1 align="center">병원 영수증 OCR 기록·일정 관리 웹</h1>

<p align="center">병원 영수증에서 진료·검사 일정을 찾아, 원본을 보며 확인한 뒤 환자별 캘린더에 기록하는 웹 서비스입니다.</p>

<p align="center"><strong>개인 웹 프로젝트</strong></p>

<p align="center">
  <code>React + Vite</code> · <code>FastAPI</code> · <code>PaddleOCR</code> · <code>PostgreSQL</code>
</p>

## 1. 프로젝트 소개

**프로젝트명** · MediLog

영수증 원본과 확정된 일정을 환자별로 관리합니다. 홈에서는 환자 한 명의 일정을 보거나 전체 환자의 일정을 모아 볼 수 있습니다.

## 2. 프로젝트 개요

- **문제** · 영수증에는 진료일과 예약일이 함께 적힐 수 있어, 다음 일정을 옮길 때 날짜와 시간을 다시 확인해야 합니다.
- **목적** · 날짜와 일정 후보를 추출하고, 사용자가 영수증 원본을 보며 확인한 내용을 기록합니다.
- **기능** · 환자별 문서 관리, OCR 결과 검수, 전체·개별 환자 일정 조회, 보험 청구용 PDF·ZIP 생성, 체험용 영수증 생성

### 2-1. 기술 스택

| 영역 | 기술 | 사용한 곳 |
| --- | --- | --- |
| 프런트엔드 | React, Vite | 환자 선택, 캘린더, OCR 검수, 문서·청구 화면 |
| 백엔드 | Python, FastAPI | 이미지 입력 검증, OCR 호출, 기록·청구 API |
| OCR | PaddleOCR PP-OCRv5 | 백엔드에서 영수증의 글자와 좌표 인식 |
| 데이터베이스 | PostgreSQL, Psycopg | 환자, 문서, 일정, 청구용 파일 저장 |
| 파일 생성 | Canvas, jsPDF, JSZip | 체험용 PNG와 청구용 PDF·ZIP 생성 |
| 실행 환경 구성 | Docker Compose, Nginx | 웹·API·DB 실행과 API 요청 전달 |

### 2-2. 실행 환경

Windows에서 Docker Desktop의 Linux 컨테이너로 실행했습니다. Compose에서 웹, FastAPI, PostgreSQL 18을 구동합니다. 기본 웹 주소는 [http://localhost:8080/](http://localhost:8080/)입니다.

## 3. 시스템 아키텍처

![시스템 아키텍처 사진 자리](assets/readme/system-architecture.png)

구성도에는 브라우저가 Nginx를 통해 FastAPI에 요청하는 경로, 백엔드에서 PaddleOCR와 영수증 파서를 실행하는 위치, PostgreSQL 저장·조회 경로를 담습니다. 화살표에는 영수증 이미지, 텍스트·좌표, 일정 후보, 검수 결과를 표시합니다.

### 3-1. 처리 흐름

![처리 흐름 사진 자리](assets/readme/processing-flow.png)

**환자 선택 → 영수증 업로드 → OCR → 일정 후보 추출 → 원본 대조·수정 → 확정 저장 → 캘린더 조회**

### 3-2. DB 설계

![DB 설계 사진 자리](assets/readme/database-design.png)

환자 한 명에 여러 문서와 청구 묶음을 연결합니다. 일정은 원본 문서 ID를 통해 해당 문서와 환자로 연결됩니다. 문서를 확정할 때 문서 수정과 일정 반영은 같은 트랜잭션에서 처리합니다. [PostgreSQL 스키마](backend/database/hospital_records_schema.sql)

## 4. 구현 화면

| 화면 | 캡처에 담을 동작 |
| --- | --- |
| 홈 · 환자별 달력 | 환자 한 명을 선택하고 월간 달력과 최근 문서 확인 |
| 홈 · 전체 환자 보기 | 전체 환자 선택, 환자별 건수 버튼 전환, 일정과 문서의 환자명 확인 |
| 환자 관리 | 이름·별명으로 환자 등록, 등록 정보 수정 |
| 진료·검사 | 예정·완료 상태, 진료·검사 종류, 날짜 기준으로 목록 조회 |
| 병원 기록 | 환자를 선택해 등록 문서를 조회하고 원본 이미지 열기 |
| 문서 업로드 | 영수증 사진을 선택하고 OCR 분석 시작 |
| OCR 검수 | 원본 인식 영역을 보면서 문서 정보와 예약 후보를 확인·수정 |
| 보험 청구 준비 | 환자별 영수증 선택, 미리보기, PDF·ZIP 묶음 생성 및 저장 |
| 청구 묶음 이력 | 만들어 둔 묶음 재다운로드와 사용 완료 상태 관리 |
| 체험용 영수증 만들기 | 이름과 진료일 입력, 예약 진료·검사일 추가, PNG 미리보기 |

## 5. 핵심 기능

### 5-1. 영수증 OCR과 일정 후보 추출

FastAPI는 업로드한 이미지의 형식과 크기를 확인한 뒤, 백엔드에서 PaddleOCR PP-OCRv5를 실행합니다. 결과의 글자, 좌표, 신뢰도를 파서에 넘깁니다.

파서는 `진료일`과 `검사일` 제목을 찾고, 두 제목 사이의 위치를 기준으로 영수증을 두 열로 나눕니다. 각 열에서 예약 날짜를 찾아 그 다음 날짜가 나오기 전까지를 같은 일정으로 묶습니다. 진료 쪽은 시간·진료과·담당의, 검사 쪽은 검사명과 장소 등 인식된 값을 후보로 구성합니다. 제목이나 날짜를 찾지 못한 경우에는 확인이 필요한 내용을 반환합니다. [OCR API](backend/ocr/ocr_api.py) · [영수증 파서](backend/ocr/snuh_receipt_parser.py)

### 5-2. 원본 검수와 환자별 일정 관리

검수 화면에서 후보가 나온 영역을 영수증 원본 위에 표시합니다. 사용자는 원본과 비교하며 날짜, 시간, 진료과 등 저장할 내용을 확인하고 고칠 수 있습니다. 확정할 때 문서와 연결된 일정을 함께 저장합니다.

홈에서는 환자 한 명 또는 전체 환자의 일정을 달력에 표시합니다. 전체 보기에서 오른쪽 목록을 환자별로 좁힐 수 있고, 버튼의 건수는 조회 중인 월이나 선택 날짜 기준으로 계산합니다. 일정과 최근 문서에는 환자명이 표시됩니다. 진료·검사 화면에서는 예정 일정을 완료로 표시하거나, 완료된 일정을 예정으로 되돌릴 수 있습니다. [OCR 검수 화면](frontend/src/screens/hospital-records/OcrReviewDialog.jsx) · [저장 API](backend/patient_document_records_api.py) · [홈 캘린더](frontend/src/screens/home-calendar/HomeCalendarPage.jsx) · [진료·검사 화면](frontend/src/screens/appointment-management/AppointmentManagementPage.jsx)

### 5-3. 체험용 영수증과 보험 청구 준비

체험용 영수증에서 해당 진료일의 기본값은 오늘이며 직접 바꿀 수 있습니다. 예약 진료일과 검사일은 각각 최대 3건을 추가할 수 있습니다. Canvas가 이름과 날짜를 영수증 양식에 그려 미리보기와 다운로드에 사용할 PNG를 만듭니다.

보험 청구 준비 화면에서는 환자의 영수증을 골라 하나의 PDF 또는 개별 PDF를 담은 ZIP으로 내보낼 수 있습니다. 생성한 묶음을 환자별로 저장하고 다시 내려받거나 사용 완료 상태를 표시할 수 있습니다. [체험용 영수증 생성](frontend/src/screens/hospital-records/demoReceiptImage.js) · [보험 청구 화면](frontend/src/screens/insurance-claims/InsuranceClaimsPage.jsx) · [청구 파일 API](backend/insurance_claim_files_api.py)

## 6. 폴더 구조

```text
MediLog/
├── frontend/
│   ├── public/                         # 파비콘과 체험용 영수증 PNG 양식
│   ├── src/
│   │   ├── startReactApp.jsx           # React 앱 실행 진입점
│   │   ├── HospitalRecordsApp.jsx      # 환자 선택·공용 상태·메뉴 연결
│   │   ├── api/                        # 요청 주소와 API 호출 함수
│   │   ├── screens/
│   │   │   ├── home-calendar/          # 월간 달력과 전체 환자 일정
│   │   │   ├── patient-management/     # 환자 등록·수정
│   │   │   ├── appointment-management/ # 진료·검사 목록과 완료 처리
│   │   │   ├── hospital-records/       # 문서 업로드·OCR 검수·체험 영수증
│   │   │   └── insurance-claims/       # 청구용 파일 생성과 이력
│   │   ├── shared-components/          # 공용 모달, 아이콘, 문서·일정 목록
│   │   └── shared-styles/              # 공통 레이아웃과 폼 스타일
│   ├── Dockerfile                      # React 빌드와 Nginx 이미지 구성
│   └── nginx.conf                      # 정적 파일 제공과 /api/ 전달
├── backend/
│   ├── main.py                         # FastAPI 앱과 라우터 연결
│   ├── patient_document_records_api.py # 환자·문서·일정 API
│   ├── insurance_claim_files_api.py    # 청구용 파일 저장·조회 API
│   ├── ocr/                            # PaddleOCR 실행과 영수증 파싱
│   ├── database/                       # PostgreSQL 연결·스키마·초기화
│   └── tests/                          # 기록 API 테스트
├── ocr-evaluation/                     # OCR 평가 도구와 정답표 예시
├── assets/readme/                      # README 이미지
├── .env.example                        # 로컬 실행 설정 예시
└── compose.yaml                        # 웹·백엔드·DB 서비스 구성
```

## 7. 문제 해결 및 검증

### ① 영수증에서 진료·검사 예약일 구분

- **문제** · 한 영수증에 당일 진료일과 다음 예약일이 함께 적혀 있어, 날짜만 뽑으면 어떤 날짜를 일정으로 등록해야 하는지 구분하기 어려웠습니다.
- **원인** · 날짜 표기는 비슷하지만 의미는 지면상의 위치에 따라 달랐습니다. 예약 진료와 검사는 각각 다른 열에 있고, 시간·진료과·검사명은 해당 날짜 아래에 이어집니다.
- **해결** · OCR 좌표에서 `진료일`과 `검사일` 제목을 찾고, 두 제목 사이를 기준으로 열을 나눴습니다. 열마다 날짜에서 다음 날짜가 나오기 전까지의 내용을 한 건으로 묶고, 사용자가 원본과 후보를 대조해 수정할 수 있게 했습니다.
- **확인한 내용** · 파서 코드에서 열 경계와 날짜별 묶음 기준을 확인할 수 있습니다. 양식별 추출 정확도는 별도 평가가 필요합니다.
- **근거** · [일정 추출 코드](backend/ocr/snuh_receipt_parser.py) · [OCR 검수 화면](frontend/src/screens/hospital-records/OcrReviewDialog.jsx) · [OCR 평가 방법](ocr-evaluation/README.md)

### ② Gemma 실험 중 처리 지연과 예약 행 누락

- **문제** · Gemma 4 E2B로 영수증을 처리한 일부 테스트에서 응답을 오래 기다렸고, 일정이 적힌 줄이 결과에 빠지기도 했습니다.
- **원인 확인** · 초기 방식에서는 모델이 이미지 읽기와 구조화된 일정 추출을 한 번에 처리했습니다. 테스트에서 지연과 누락을 관찰했으며, 모델 내부의 어느 단계에서 문제가 발생했는지는 확인하지 못했습니다.
- **해결** · 영수증 글자와 좌표는 PaddleOCR에서 얻고, 예약 후보는 Python 파서에서 구성하도록 역할을 나눴습니다. 확인이 필요한 값은 원본과 함께 검수 화면에 표시합니다.
- **확인한 내용** · 최종본에 OCR과 파싱이 분리된 구조를 적용했습니다. 같은 이미지로 두 모델의 속도와 정확도를 정량 비교한 결과는 없습니다.
- **근거** · [PaddleOCR 실행 코드](backend/ocr/paddle_ocr.py) · [영수증 파서](backend/ocr/snuh_receipt_parser.py)

### ③ 전체 환자 일정에서 환자 구분

- **문제** · 기존 홈에서는 환자 선택을 바꿔야 다른 환자의 일정을 볼 수 있었습니다. 일정이 같은 날짜에 모이면 각 카드가 누구의 일정인지 구분할 표시도 필요했습니다.
- **원인** · 화면은 선택한 환자 ID 하나로 일정과 문서를 걸러냈고, 목록에 환자 이름을 표시할 필요가 없었습니다.
- **해결** · 홈에 전체 환자 보기를 추가하고 일정 카드와 최근 문서에 환자명을 표시했습니다. 일정 패널의 환자별 건수 버튼으로 목록 범위를 좁힐 수 있게 했습니다.
- **확인한 결과** · 로컬 브라우저에서 전체 보기, 버튼 선택 상태, 날짜에 따른 건수 변화를 확인했습니다. 테스트 DB에는 환자 한 명만 있어 같은 시간대에 여러 환자의 일정이 표시되는 상황은 확인하지 못했습니다.
- **근거** · [홈 화면과 환자별 필터](frontend/src/screens/home-calendar/HomeCalendarPage.jsx) · [일정·문서 표시 컴포넌트](frontend/src/shared-components/DocumentAndAppointmentLists.jsx)

### ④ 체험용 영수증의 날짜가 매번 동일한 문제

- **문제** · 체험용 영수증을 여러 번 생성해도 같은 진료일과 예약일이 들어가, 다른 날짜를 입력한 경우를 시연하기 어려웠습니다.
- **원인** · 이미지 생성 함수가 날짜 문자열을 고정해 영수증 양식에 그렸습니다.
- **해결** · 폼에서 해당 진료일과 예약 진료·검사일을 받아 PNG에 반영했습니다. 예약 날짜는 양식에 마련된 칸에 맞춰 진료와 검사 각각 최대 3건을 입력할 수 있게 했습니다.
- **확인한 결과** · 진료·검사 예약을 각각 3건 입력해 브라우저에서 PNG 미리보기를 생성했고, 다운로드 링크가 같은 이미지를 가리키는 것도 확인했습니다. 실제 파일 저장과 생성 PNG의 OCR 재인식은 확인하지 못했습니다.
- **근거** · [날짜 입력 폼](frontend/src/screens/hospital-records/DemoReceiptForm.jsx) · [PNG 생성 코드](frontend/src/screens/hospital-records/demoReceiptImage.js)

### 새 환경에서의 실행 확인

- **검증 방법** · 전달용 ZIP을 기존 로컬 실행 환경과 분리된 Docker Compose 프로젝트에서 시작한 뒤 `/api/state`를 호출했습니다.
- **확인한 결과** · 웹·API·DB 기동 후 환자·문서·일정이 모두 0건인 응답을 확인했습니다.
- **근거** · [Docker Compose 서비스 구성](compose.yaml) · [기록 조회 API](backend/patient_document_records_api.py)

## 8. 설치 및 실행

### 8-1. Docker Desktop 준비

Windows에서 Docker Desktop을 설치하고 실행합니다. Linux 컨테이너 엔진이 시작된 뒤 PowerShell에서 아래 두 명령을 실행합니다. `docker version` 출력에 `Server` 항목이 보이면 엔진까지 연결된 상태입니다. [Windows용 Docker Desktop 공식 설치 안내](https://docs.docker.com/desktop/setup/install/windows-install/)

```powershell
docker version
docker compose version
```

### 8-2. 프로젝트 폴더 찾기

GitHub 저장소의 **Code → Download ZIP**으로 소스를 내려받고 압축을 풉니다. 이미 소스 폴더가 있다면 그 폴더를 사용합니다. 파일 탐색기에서 `compose.yaml`, `frontend`, `backend`가 나란히 보이는 폴더를 열고, 주소 표시줄에 `powershell`을 입력한 뒤 Enter를 누릅니다.

```powershell
Test-Path .\compose.yaml
```

`True`가 나오면 다음 단계로 이동합니다.

### 8-3. DB 비밀번호 설정

처음 실행할 때만 `.env.example`에서 설정 파일을 복사합니다. 아래 명령은 기존 `.env`가 있으면 유지합니다.

```powershell
if (-not (Test-Path .env)) {
    Copy-Item .env.example .env
}
notepad .env
```

메모장에서 `DB_PASSWORD=` 뒤에 로컬 DB에서 사용할 비밀번호를 입력하고 저장합니다. 이미 사용 중인 PostgreSQL 볼륨이 있다면 그 DB의 기존 비밀번호를 사용합니다. 처음 실행할 때는 Compose가 같은 값을 DB와 백엔드에 모두 전달합니다.

### 8-4. 빌드하고 시작하기

```powershell
docker compose up --build -d --wait
docker compose ps
```

처음 실행하면 필요한 이미지를 내려받고 프로젝트를 빌드합니다. 웹·API·DB가 시작되면 [MediLog 로컬 화면 열기](http://localhost:8080/)로 접속합니다. 새 DB에서 시작했다면 환자 관리에서 테스트용 환자를 등록한 뒤, 체험용 영수증 메뉴를 사용할 수 있습니다. 첫 OCR 요청에서는 모델 다운로드 때문에 응답이 늦어질 수 있습니다.

### 8-5. 화면이 열리지 않을 때

| 증상 | 확인할 항목 |
| --- | --- |
| `docker` 명령을 찾을 수 없음 | Docker Desktop을 설치한 뒤 PowerShell을 다시 열기 |
| Docker 엔진에 연결할 수 없음 | Docker Desktop 실행 여부와 `docker version`의 `Server` 항목 확인 |
| `no configuration file provided` | `compose.yaml`이 있는 폴더에서 다시 실행 |
| `Set DB_PASSWORD` | 프로젝트 루트의 `.env`에 `DB_PASSWORD`가 채워져 있는지 확인 |
| 8080 포트를 이미 사용 중 | `.env`의 `WEB_PORT`를 예를 들어 `8081`로 바꾸고 다시 실행한 뒤 해당 포트로 접속 |
| 웹은 열리는데 기록 조회나 OCR이 실패 | `docker compose logs --tail=80 web api db`로 어느 서비스에서 오류가 났는지 확인 |

### 8-6. 종료와 다시 실행

```powershell
docker compose down
docker compose up -d --wait
```

첫 명령은 서비스를 종료하고 두 번째 명령은 같은 프로젝트를 다시 시작합니다. 일반 종료 시 DB 기록과 OCR 모델 캐시는 Docker 볼륨에 보관됩니다.

## 9. 관련 문서

### 현재 저장소에서 볼 수 있는 자료

| 자료 | 내용 |
| --- | --- |
| [OCR 평가 안내](ocr-evaluation/README.md) | 평가용 정답표 작성과 일정 추출 결과 확인 |
| [PostgreSQL 스키마](backend/database/hospital_records_schema.sql) | 환자·문서·일정·청구 묶음 테이블, 제약 조건 |
| [OCR API](backend/ocr/ocr_api.py) | 이미지 인식 요청과 기존 OCR 응답 재분석 |
| [기록 API 테스트](backend/tests/test_patient_document_records_api.py) | 문서·일정 저장과 갱신 동작을 검증하는 테스트 코드 |

### `docs`를 추가할 때 넣을 문서

| 문서 | 담을 내용 |
| --- | --- |
| `docs/api_reference.md` | OCR·환자·문서·일정·보험 청구 API의 요청과 응답, 오류 예시 |
| `docs/database_design.md` | ERD, 테이블 관계, 문서를 확정할 때 일정이 함께 저장되는 방식 |
| `docs/ocr_pipeline.md` | PaddleOCR 적용, 진료·검사 영역 분리, 좌표 기반 파싱 규칙과 지원 양식 |
| `docs/test_and_validation.md` | 샘플 입력, 실행 환경, 실제 검증 결과, 아직 확인하지 않은 항목 |
| `docs/deployment.md` | 학교 서버 업데이트, 도메인에서 `/api/`를 전달하는 구성, 기존 DB 볼륨 유지 방법 |
| `docs/troubleshooting.md` | 변경 과정에서 확인한 문제와 원인, 해결 방법, 재검증 근거 |
