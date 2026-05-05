# 시뮬레이션 알고리즘 v1

## 1. 메인샤프트 시간축

`T_cycle = 60 / targetCPM` (초). 한 사이클을 N=1000 샘플로 균등 분할.
`angle(t) = (t / T_cycle) × 360°`

## 2. PRESS 캠 보간

- Parametric: 식 직접 평가 (modified-sine, 60-180-120)
- CSV: 정렬된 (각도, 리프트) 페어 사이 선형 보간
- 공통 인터페이스: `lift(angle_deg) → mm`

## 3. 피드 윈도우

`lift(angle) ≤ sheetClearance` 인 가장 긴 연속 각도 구간.
단일 사이클 내 wrap-around 허용 (말단에서 시작점으로 이어지는 구간).

## 4. FEED 모션 프로파일

### Trapezoidal

대칭 3구간 (가속:등속:감속 = 1:1:1).
거리 D, 가속 한계 a 주어짐.
- T_acc = √(D / (2a))
- peakVel = a · T_acc
- T_total = 3 · T_acc

### S-curve (jerk-limited triangular)

7-segment 단순화 (등속/등가속 구간 없는 4-jerk-segment).
거리 D, jerk 한계 J 주어짐.
- T_j = ∛(D / (2J))
- T_total = 4 · T_j
- 각 구간 closed-form 적분 (cubic position, quadratic velocity, linear accel)

## 5. UW/RW 평균 라인 속도

`v_line_avg = notchPitch / T_cycle`. UW/RW는 이 속도로 일정 회전.

## 6. 액티브 댄서 모델

### 운동학

시트가 댄서 롤을 wrapCount 회 감으면, 댄서가 d 변위 시 저장 시트 길이는 `2 · wrapCount · d` 변함. 양변 시간 미분:

- `v_dancer(t) = (v_in − v_out) / (2 · wrapCount)`
- UW측: `v_in = v_line_avg`, `v_out = v_FEED(t)`
- RW측: `v_in = v_FEED(t)`, `v_out = v_line_avg`

### 위치 적분

`pos(t) = pos(0) + ∫ v_dancer dt` (사다리꼴 적분).
정상상태 사이클에서 적분=0이므로 위치는 주기적. 초기 위치는 행정 중앙(maxStroke/2)에 배치.

### 요구 힘

`F_dancer = 2 · wrapCount · T_setpoint` (액티브 모드, 정적).

### 가정

- 댄서 서보가 시트 장력을 setpoint로 정확히 유지 (응답 지연·외란 무시)
- 권취경 변화는 한 사이클 내 정적

## 7. 검증 규칙

| 검증 | 기준 |
|------|------|
| CPM PASS | `feed_required_ms ≤ feed_window_ms` |
| jerk PASS | `peak_jerk ≤ material_jerk_limit` |
| UW 댄서 PASS | `requiredStroke ≤ uwDancer.maxStroke` |
| RW 댄서 PASS | `requiredStroke ≤ rwDancer.maxStroke` |
