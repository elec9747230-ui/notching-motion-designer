# 노칭 모션 디자이너 — v1 설계 문서

**작성일:** 2026-05-05
**상태:** 설계 완료, 구현 계획 작성 대기

## 1. 목적과 범위

### 1.1 툴 목적
2차 전지 노칭기 라인의 **기계 설계·견적·검토 단계**에서 모션 타당성을 시뮬레이션하는 웹 기반 툴. 신규 라인 견적 또는 기존 라인 재활용 검토 시, 목표 CPM 달성 가능성·축 동기·장력 변동을 빠르게 검증하는 것이 목적이다.

### 1.2 대상 노칭기 타입
- **금형(프레스) 노칭** — 기계식 캠 박스 타입
- 메인 모터가 메인샤프트를 회전시키고, 캠 박스가 PRESS 슬라이드를 구동하며, FEED 서보가 메인샤프트 각도에 전자 캠 동기되는 구조

### 1.3 다루는 축 (4개)
| 축 | 역할 | 제어 방식 |
|----|------|----------|
| UW (Unwinder) | 시트 풀어줌 | 토크 제어 (장력 일정) |
| FEED | 시트 인덱싱 | 위치 제어 (메인샤프트 동기) |
| PRESS | 슬라이드 상하 | 메인샤프트 직결 (캠 박스 고정) |
| RW (Rewinder) | 시트 권취 | 토크 제어 (장력 일정) |

댄서·EPC는 v2 이후로 연기.

### 1.4 v1 비포함
- 모터 측 동역학 (감속비·관성·요구 토크 환산) — Layer 2로 분리, v2 이후
- 장력의 동적 모델 (권취경 변화, 댄서 거동) — v2
- jerk FFT/진동 스펙트럼 분석 — v2
- 다국어 (영문) — v2
- 백엔드/계정/공유 기능 — v2 이후

## 2. 레이어 구조

```
Layer 1 (v1 핵심) — 엔드 이펙터 운동학
  - FEED 시트 표면 위치/속도/가속/jerk
  - PRESS 슬라이드 위치/속도 (캠 곡선)
  - UW/RW 웹 표면 장력 (1차 모델)
  → "이 동작이 가능한가, CPM 달성하나, 위상 맞나, 장력 OK?"

Layer 2 (v2 이후) — 축 동역학
  - 감속비·기어비 적용 → 모터 측 환산
  - 모터 관성·마찰·외란 모델
  - 요구 토크/RPM, 카탈로그 매칭
  → "실제 모터로 구현 가능한가, 어떤 모터가 적합한가"
```

v1은 모든 수치를 **엔드 이펙터 기준**으로 표현한다. 모터 측 환산은 의도적으로 빠진다.

## 3. 핵심 산출물 (Q4 F안)

시뮬레이션 1회 실행 시 다음 5개 지표가 한 번에 산출된다. 각 지표의 v1 정밀도가 다름을 명시한다.

| 지표 | v1 정밀도 | 설명 |
|------|----------|------|
| A. CPM 달성 | 정확 | feed_required_ms ≤ feed_window_ms 이면 PASS |
| B. 엔드 이펙터 요구 사양 | 정확 | FEED 표면 피크 속도/가속/힘, PRESS 슬라이드 피크 속도 |
| C. FEED↔PRESS 위상 동기 | 정확 | 피드 윈도우 점유율 (%), 인덱싱 종료-프레스 진입 마진 |
| D. UW/RW 장력 변동 | 1차 추정 | 코어 관성 기반 ΔT/T_setpoint, 권취경 정적 |
| E. jerk·진동 평가 | 표시만 | 피크 jerk vs 재료별 한계값 (한계 초과 경고) |

**원칙:** "전부 나오되 어느 게 정확치이고 어느 게 추정치인지 명확히 표시" — 사용자가 어느 지표를 절대값으로 신뢰하고 어느 지표를 비교 참고로 쓸지 판단 가능해야 한다.

## 4. 입력값 범위

### 4.1 사용자가 직접 입력
**(a) 라인 사양**
- 목표 CPM
- 시트 두께·폭
- 노치 피치 (FEED 1회 인덱싱 거리)
- 재료 선택 (드롭다운)

**(b) 기계 사양 — 엔드 이펙터 기준**
- 프레스 캠 곡선 (라이브러리 선택 또는 CSV 업로드)
- 프레스 행정·시트 클리어런스
- FEED 롤 직경
- UW/RW 코어 직경·최대 권취경

### 4.2 내부 룩업
**(d) 재료 물성** — 시트 두께+소재에서 자동 룩업
- 양극(NCM), 양극(LFP), 음극, 동박(Cu), 알루미늄박(Al) 5종 프리셋
- 단위중량(g/m²), 마찰계수, jerk 한계값

### 4.3 v1 입력 제외
- 모터 사양 (정격 토크/RPM, 관성)
- 감속비·기어비
- → Layer 2에서 처리

## 5. 캠 입력 방식

| 방식 | 용도 | 데이터 형식 |
|------|------|-----------|
| 표준 캠 라이브러리 (parametric) | 신규 라인 검토 | Modified Sine, 60-180-120 등 파라미터형 |
| CSV import | 기존 캠박스 활용 견적 | (각도°, 리프트mm) 페어 |

내부적으로는 둘 다 `lift(angle_deg) → mm` 인터페이스로 통일된다.

## 6. FEED 모션 프로파일

- **Trapezoidal** (3구간 직선) + **S-curve** (7-segment, jerk-limited) 두 종을 토글 비교
- 5차 다항식·키프레임은 v2 이후
- 사용자가 jerk_limit를 설정하지 않으면 재료별 권장값 사용

## 7. 아키텍처 (3-layer)

```
┌─────────────────────────────────────────┐
│  UI Layer (React + TypeScript)           │
│  - 입력 폼, 결과 차트(Plotly), 라이브러리 │
└──────────────┬──────────────────────────┘
               │ TypeScript types
┌──────────────▼──────────────────────────┐
│  Simulation Engine (Web Worker)          │
│  - 메인샤프트 시간축                      │
│  - 캠 lift(θ) 룩업                       │
│  - FEED 모션 프로파일러                  │
│  - UW/RW 장력 1차 모델                   │
│  - 위상 동기 검증                        │
└──────────────┬──────────────────────────┘
               │
┌──────────────▼──────────────────────────┐
│  Data Layer                              │
│  - localStorage (프로젝트, 라이브러리)    │
│  - JSON import/export                     │
│  - 재료 룩업 테이블 (내장)                │
└──────────────────────────────────────────┘
```

**핵심 원칙:**
- `engine/` 내부는 React/DOM 의존 없음 — 순수 함수, 단위테스트 용이
- UI는 Web Worker 메시지로만 엔진 호출 → 메인 스레드 블로킹 없음
- 엔진은 throw 하지 않음 — 모든 실패는 `SimResult.warnings[]`로 표현

## 8. 모듈 분할

```
src/
├── types/                  # 전역 타입 정의
├── engine/                 # 시뮬레이션 엔진 (순수 함수)
│   ├── mainShaft.ts        # 메인샤프트 각도/시간 변환
│   ├── camProfile.ts       # 캠 곡선 보간 (parametric + CSV)
│   ├── feedWindow.ts       # 피드 윈도우 추출
│   ├── motionProfile.ts    # Trap, S-curve 생성
│   ├── tensionModel.ts     # UW/RW 장력 1차 모델
│   ├── simulator.ts        # 모듈 조합 → SimResult
│   └── worker.ts           # Web Worker entry
├── library/
│   ├── materials.ts        # 재료 5종 룩업
│   └── camPresets.ts       # 표준 캠 라이브러리
├── storage/
│   ├── projectStore.ts     # localStorage CRUD
│   └── jsonIO.ts           # import/export
├── ui/
│   ├── App.tsx
│   ├── panels/
│   │   ├── InputPanel.tsx
│   │   ├── ResultDashboard.tsx
│   │   ├── PhaseSyncChart.tsx
│   │   ├── FeedMotionChart.tsx
│   │   ├── TensionChart.tsx
│   │   └── ProjectList.tsx
│   └── widgets/            # 입력 위젯, 단위 표시 컴포넌트
└── main.tsx
```

## 9. 데이터 모델 (TypeScript)

```ts
type LineSpec = {
  targetCPM: number;
  sheetThickness_mm: number;
  sheetWidth_mm: number;
  notchPitch_mm: number;
  material: 'cathode_NCM' | 'cathode_LFP' | 'anode' | 'Cu_foil' | 'Al_foil';
};

type MachineSpec = {
  press: {
    cam: CamProfile;
    strokeLength_mm: number;
    sheetClearance_mm: number;
  };
  feed: { rollDiameter_mm: number };
  unwinder: { coreDiameter_mm: number; maxRollDiameter_mm: number };
  rewinder: { coreDiameter_mm: number; maxRollDiameter_mm: number };
};

type CamProfile =
  | { kind: 'parametric'; type: 'modified-sine' | '60-180-120'; params: Record<string, number> }
  | { kind: 'csv'; lift_mm_byAngle: Array<{ angle_deg: number; lift_mm: number }> };

type FeedMotionConfig = {
  profile: 'trapezoidal' | 's-curve';
  accelLimit_mm_s2?: number;   // Trapezoidal용 (미지정 시 재료 기본값)
  jerkLimit_mm_s3?: number;    // S-curve용 (미지정 시 재료 기본값)
};

type Project = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  line: LineSpec;
  machine: MachineSpec;
  feedMotion: FeedMotionConfig;
  notes: string;
};

type Warning = {
  severity: 'error' | 'warning' | 'info';
  code: 'CPM_FAIL' | 'FEED_WINDOW_ZERO' | 'JERK_EXCEED' | 'TENSION_VARY' | 'CAM_INVALID' | 'INPUT_MISSING';
  message_ko: string;
  context?: Record<string, number>;
};

type TensionTrace = {
  time_s: number[];
  tension_N: number[];
  setpoint_N: number;
  variation_pct: number;
};

type SimResult = {
  pass: boolean;
  warnings: Warning[];
  cpm: { achieved: number; target: number; pass: boolean };
  feedWindow: { occupancy_pct: number; available_ms: number; required_ms: number; pass: boolean };
  feed: { peakVel_mm_s: number; peakAccel_mm_s2: number; peakJerk_mm_s3: number };
  press: { peakSlideVel_mm_s: number; peakSlideAccel_mm_s2: number };
  tension: { unwinder: TensionTrace; rewinder: TensionTrace };
  traces: {
    time_s: number[];
    mainShaftAngle_deg: number[];
    pressLift_mm: number[];
    feedPos_mm: number[];
    feedVel_mm_s: number[];
    feedAccel_mm_s2: number[];
    feedJerk_mm_s3: number[];
  };
};
```

## 10. 시뮬레이션 알고리즘 (파이프라인)

```
[Project 입력]
   │
   ▼
1. 메인샤프트 시간축 생성
   T_cycle = 60 / targetCPM
   N = 1000 샘플
   → time[], mainShaftAngle[]
   │
   ▼
2. PRESS 리프트 평가
   각 angle에 cam.lift(angle) 적용 → pressLift_mm[]
   │
   ▼
3. 피드 윈도우 추출
   pressLift > sheetClearance 인 연속 각도 구간
   → windowStart_deg, windowEnd_deg, available_ms
   │
   ▼
4. FEED 모션 프로파일 생성
   인덱싱 거리 = notchPitch_mm
   가용 시간 = available_ms
   프로파일에 맞춰 위치/속도/가속/jerk 곡선 계산
   T_required > T_avail 이면 fail flag
   │
   ▼
5. UW/RW 장력 트레이스
   라인 평균 속도 = notchPitch / T_cycle
   T(t) = T_setpoint ± I_roll · α(t) / r_roll
   │
   ▼
6. 검증 & 경고 수집
   - CPM, 윈도우, jerk, 장력 한계 비교
   - SimResult.warnings[] 누적
   │
   ▼
[SimResult]
```

### 핵심 알고리즘 상세

**캠 보간:** parametric은 식 직접 평가, CSV는 선형 보간. 공통 인터페이스 `lift(angle_deg) → mm`.

**피드 윈도우:** angle 0°→360° 스캔. lift ≤ sheetClearance 첫 구간을 윈도우로 식별. 윈도우가 안 잡히면 즉시 FAIL.

**Trapezoidal:** 3구간(가속-등속-감속). 사용자가 `accelLimit_mm_s2`(또는 재료별 기본값) 지정 → 거리 D, 가속 한계 a, 등속 비율 50% 기본으로 T_required 계산. peak jerk는 가속 전환 시점의 유한차분 값으로 보고.

**S-curve:** 7-segment, jerk-limited. 사용자 `jerkLimit_mm_s3`(또는 재료별 기본값) 지정 → 시간 최적 jerk-limited 곡선. 양 프로파일 모두 같은 D를 같은 T_required 안에 끝내므로 비교 시 가속/jerk 피크 차이가 시각화됨.

**장력 1차 모델:** `T_unwinder(t) = T_setpoint − I_uw · dω/dt · r_core/r_current`, 권취경은 한 사이클 내 정적.

### 검증 규칙
| 검증 | 기준 |
|------|------|
| CPM PASS | feed_required_ms ≤ feed_window_ms |
| jerk PASS | peak_jerk ≤ material_jerk_limit |
| 장력 PASS | (T_max − T_min) / T_setpoint ≤ 20% (기본값) |

### 성능 목표
- 1회 시뮬 (N=1000, 4축) < 50ms (Web Worker 안)
- 입력 변경 시 100ms 디바운스 후 자동 재시뮬레이션
- 메인 스레드는 UI 렌더링만

## 11. UI 레이아웃

단일 페이지, 좌(입력 320px) + 우(결과 탭) 분할.

```
┌──────────────────────────────────────────────────────────┐
│ 헤더: [노칭 모션 디자이너] [프로젝트▾][라이브러리][Export]│
├──────────────────┬───────────────────────────────────────┤
│ 좌: 입력 패널    │ 우: 결과 패널                         │
│  ▼ 라인 사양     │  탭: [요약][위상][FEED][장력]         │
│  ▼ 기계 사양     │       [엔드이펙터][JSON]              │
│  ▼ FEED 모션     │                                       │
│  [💾 저장]       │  하단: PASS/FAIL 상태바              │
└──────────────────┴───────────────────────────────────────┘
```

**상호작용:**
- 입력 변경 → 100ms 디바운스 → Worker 시뮬 → 차트 갱신
- 모든 입력 옆에 단위 표시
- PASS/FAIL은 상단 상태바 색깔로 즉각 표시

**탭 내용:**
| 탭 | 내용 |
|----|------|
| 요약 | 4개 카드 (CPM, 윈도우 점유율, jerk, 장력) + 경고 리스트 |
| 위상 동기 | x: 메인샤프트 각도, y: PRESS 리프트(좌)/FEED 위치(우) 듀얼. 윈도우 음영 |
| FEED 모션 | 4단 차트 (위치/속도/가속/jerk vs 시간). Trap/S-curve 토글 비교 |
| 장력 | UW/RW 시간축 장력. 허용 변동 점선 |
| 엔드 이펙터 | 표 — FEED 표면, PRESS 슬라이드 피크값 |
| JSON | SimResult 미리보기 + Download |

## 12. 에러 처리

3단계:
1. **입력 검증** — Zod 스키마, 폼 레벨 차단 (음수, 0, 비현실 값)
2. **시뮬레이션 단계** — 엔진은 throw 안 함, `SimResult.warnings[]`에 누적
3. **표시 단계** — UI는 항상 결과를 그릴 수 있어야 함 (부분 결과라도)

**원칙:** 엔진은 절대 throw하지 않는다. 모든 실패 케이스를 `pass: false` + `warnings[]`로 표현한다.

## 13. 테스트 전략

**단위 테스트 (Vitest):**
- `engine/` 모든 모듈 (순수 함수)
- 핵심 케이스:
  - 캠 보간: parametric/CSV 동일 angle에서 같은 lift
  - 피드 윈도우 추출: 알려진 캠에서 정확한 각도
  - Trap/S-curve: 경계조건 (위치(0)=0, 위치(T)=D, 속도(0)=속도(T)=0)
  - 시뮬레이터 통합: 알려진 케이스 → 기대 SimResult

**통합 테스트:**
- Worker 메시지 라운드트립
- localStorage 저장/복원

**E2E (v2):** Playwright

## 14. 기술 스택

| 항목 | 선택 |
|------|------|
| 프론트엔드 | React 18+ + TypeScript |
| 빌드 | Vite |
| 스타일 | Tailwind CSS |
| 차트 | Plotly.js |
| 입력 검증 | Zod |
| 테스트 | Vitest |
| 상태 | Zustand 또는 React Context (단순 사례면 Context) |
| 실행 환경 | 브라우저 (Web Worker 사용) |
| 백엔드 | 없음 (정적 호스팅) |
| 언어 | 한국어 UI |

## 15. 산출물 / 문서

- `README.md` — 사용법, 모션 프로파일 개념 간단 설명
- `docs/algorithm.md` — 시뮬레이션 알고리즘 수식·근거, v1 1차 모델 명시
- `docs/material-table.md` — 재료 5종 룩업 출처

## 16. 확정된 결정사항 요약

- **툴 목적:** 기계 설계·견적·검토 단계 시뮬레이션 (Q1)
- **노칭기 타입:** 금형 프레스, 기계식 캠 박스 (Q2)
- **축:** UW / FEED / PRESS / RW 4종 (Q3)
- **출력:** F안 — 5개 지표 통합, 정밀도 차등 표시 (Q4)
- **입력 범위:** 라인+기계 사양만, 모터는 Layer 2로 분리 (Q5)
- **캠 입력:** 표준 라이브러리 + CSV import (Q6)
- **FEED 프로파일:** Trap + S-curve 토글 (Q6)
- **플랫폼:** 웹, 정적 SPA, 클라이언트 사이드 시뮬

## 17. v2 이후 확장 후보

- 모터 동역학 Layer 2 (감속비·관성·요구 토크)
- 댄서·EPC 축 추가
- 권취경 동적 변화 모델
- jerk FFT/진동 스펙트럼
- 5차 다항식·키프레임 모션 프로파일
- 영문 UI
- 사내 라이브러리 공유 백엔드
