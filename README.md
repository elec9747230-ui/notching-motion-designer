# 노칭 모션 디자이너 (Notching Motion Designer)

2차 전지 노칭기 라인의 견적·검토용 모션 시뮬레이터 (v1).

## 기능

- 6축(UW / UW-DANCER / FEED / PRESS / RW-DANCER / RW) 시뮬레이션
- 메인샤프트 각도 기반 위상 동기 검증
- FEED 인덱싱: Trapezoidal / S-curve 토글 비교
- 액티브 댄서 서보 요구 사양 산출 (행정·속도·가속·힘)
- 5개 지표 통합 리포트 (CPM, 엔드이펙터, 위상동기, 댄서, jerk)

## 개발

```bash
npm install
npm run dev          # 개발 서버 (Vite)
npm run test         # 단위 테스트 (Vitest)
npm run build        # 정적 빌드
```

## 문서

- [설계 문서](docs/superpowers/specs/2026-05-05-notching-motion-designer-design.md)
- [구현 계획](docs/superpowers/plans/2026-05-05-notching-motion-designer-v1.md)
- [알고리즘 수식](docs/algorithm.md)
- [재료 테이블](docs/material-table.md)

## 기술 스택

React 18 + TypeScript + Vite + Tailwind CSS + Plotly.js + Zustand + Zod + Vitest
