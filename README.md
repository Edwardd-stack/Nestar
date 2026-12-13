<div align="center">

# 🏠 Nestar — 부동산 플랫폼 백엔드

**Real-estate platform backend · NestJS + GraphQL monorepo**

매물 등록 · 검색 · 커뮤니티 · 알림 기능을 갖춘 부동산 플랫폼의 백엔드입니다.<br/>
Backend for a real-estate platform with property listings, a community board, likes / views / follows and notifications.

> 🚧 **개발 진행 중 · Work in progress** — 회원 · 인증 API 완료, 매물 · 게시판 API 개발 중입니다.<br/>
> Member and auth APIs are done; property and board APIs are in progress.

</div>

---

## ⏱ 30초 요약 · At a glance

| | |
|---|---|
| **무엇을 · What** | 부동산 매물 플랫폼 백엔드 — 매물 · 회원(일반 / 중개인 / 관리자) · 게시판 · 댓글 · 좋아요 · 조회 · 팔로우 · 알림 |
| **구조 · Architecture** | NestJS 모노레포 — `nestar-api` (GraphQL API) + `nestar-batch` (배치 작업 · 랭킹 집계 예정) |
| **핵심 · Highlights** | 9개 컬렉션 설계 (unique 인덱스로 중복 좋아요 · 조회 · 팔로우 방지) · 역할 기반 Guard · 공통 Logging Interceptor |

## ✅ 진행 상황 · Progress

| 영역 · Area | 상태 · Status |
|---|---|
| DB 설계 · 스키마 9개 · Data model (9 schemas) | ✅ 완료 · Done |
| 인증 · Auth — JWT, `AuthGuard` · `RolesGuard` · `WithoutGuard`, `@AuthMember()` 데코레이터 | ✅ 완료 · Done |
| 회원 API · Member API — `signup` · `login` · `updateMember` · `getMember` · `getAgents` · `getAllMembersByAdmin` · `updateMemberByAdmin` | ✅ 완료 · Done |
| 비밀번호 보안 · Passwords — 가입 · 회원 수정 · 관리자 수정 모두 bcrypt 해시로 저장 (평문 저장 버그 수정) | ✅ 완료 · Done |
| 조회 기록 · View tracking — 같은 회원의 중복 조회는 한 번만 기록 | ✅ 완료 · Done |
| 매물 API · Property API | 🔄 진행 중 · In progress |
| 게시판 · 댓글 · 좋아요 · 팔로우 · 알림 · Board, comments, likes, follows, notifications | ⏳ 예정 · Planned |
| 배치 · Batch — 회원 · 매물 랭킹 집계 | ⏳ 예정 · Planned |

---

## 🗂 ER 다이어그램 · Data model

<p align="center"><img src="docs/erd.png" alt="Nestar ER diagram" width="100%" /></p>

MongoDB 9개 컬렉션 · 점선은 하나의 필드가 여러 대상을 가리키는 다형 참조입니다 (`likeRefId` · `viewRefId` · `commentRefId` → 매물 · 게시글 · 회원).<br/>
9 MongoDB collections · dashed lines are polymorphic references: one field can point to a property, an article or a member, chosen by the `*Group` enum.

### 설계 포인트 · Design notes
- **중복 방지 · No duplicates:** `likes (memberId, likeRefId)` · `views (memberId, viewRefId)` · `follows (followingId, followerId)` unique 인덱스 → 같은 회원이 같은 대상에 두 번 좋아요 · 조회 · 팔로우할 수 없음
- **같은 매물 중복 등록 방지 · No duplicate listings:** `properties (propertyType, propertyLocation, propertyTitle, propertyPrice)` unique 인덱스
- **카운터 필드 · Counters:** `memberFollowers` · `propertyLikes` · `articleComments` 등을 문서에 저장해 목록 조회 시 집계 쿼리 없이 바로 표시

## 🛠 기술 스택 · Tech stack

**Backend** — NestJS · TypeScript · GraphQL (Apollo Server, code-first) · Mongoose · MongoDB<br/>
**Auth** — JWT · bcrypt · 역할 기반 Guard (USER / AGENT / ADMIN)<br/>
**Etc** — @nestjs/schedule (batch) · WebSocket · Jest · oxlint · Prettier

## 📁 폴더 구조 · Structure

```
Nestar/
├── apps/
│   ├── nestar-api/src/
│   │   ├── components/      # member · auth · property · board-article · comment · like · view · follow
│   │   ├── schemas/         # Mongoose 스키마 (*.model.ts)
│   │   ├── libs/            # dto · enums · types · config · interceptor
│   │   └── database/        # MongoDB 연결 · connection
│   └── nestar-batch/src/    # 배치 앱 · batch app
└── docs/                    # ER 다이어그램
```

## 🚀 로컬 실행 · Run locally

```bash
# .env
#   PORT_API=3000
#   PORT_BATCH=3001
#   MONGO_DEV=mongodb://...
#   MONGO_PROD=mongodb+srv://...
npm install
npm run start:dev          # nestar-api  → http://localhost:3000/graphql (Playground)
npm run start:dev:batch    # nestar-batch
```

---

<div align="center">

Made by **[Edwardd-stack](https://github.com/Edwardd-stack)** · 2026

</div>
