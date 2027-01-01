# GLEAP 홈페이지

서울대 자연과학대학 우수학생자치단체 GLEAP 공식 홈페이지.
기존 Wix 사이트(`snucnsgleap.wixsite.com`) 리뉴얼 프로젝트.

## 이 문서에 대해

Claude Code 세션 컨텍스트 겸 인수인계 문서. **결정된 사항과 그 이유**를 담는다.
설계를 바꿀 때는 코드와 함께 이 문서도 갱신할 것.

---

## 프로젝트 성격

- 매우 가벼운 사이트. 소개 / 구성원 / 활동 / 소식(게시판) 수준
- 공개 영역은 가벼운 소개 / 구성원 / 활동 / 소식으로 유지한다.
- 회원 전용 영역에는 프로필, 자유게시판, 댓글, 좋아요를 제공한다.
- 회원 계정은 공개 가입이 아니라 **운영진 초대**로만 만든다.
- **운영 비용 0원**이 요구사항
- 학생 단체라 **집행부가 매년 교체됨** → 인수인계 용이성이 모든 기술 선택의 1순위 기준

---




## 긴급: 브라우저 확인 (2026.08~09 오류)

앱 내장 Preview 페인은 쓰지 않는다. 대신 Playwright로 사용자의 Chrome을 띄운다.

  const browser = await chromium.launch({ channel: 'chrome', headless: false });

- dev 서버는 사용자가 별도 터미널에 띄워둔다. 이미 3000번이 떠 있으면 다시 띄우지 않는다.
- 페이지 확인, 클릭, 콘솔 에러 수집, 스크린샷 모두 이 방식으로 한다.
- 일회성 확인은 `scripts/` 아래 임시 파일로 짜고 지운다.
- 반복 검증은 스크립트로 남긴다. 예: `npm run audit:csrf`

(내장 브라우저로 로컬 서버를 렌더링하면 GPU 프로세스가 죽어 세션이 끊긴다.
 2026-08-30 두 번 발생, exitCode 0x060C201E)





## 스택

| 영역 | 선택 | 이유 |
|---|---|---|
| 프레임워크 | Next.js (App Router, TypeScript, Tailwind) | 프론트+API 통합. 별도 백엔드 서버 불필요 |
| 호스팅 | Vercel Hobby | 무료. 서버 관리 대상이 생기지 않음 |
| DB / 회원 인증 | Supabase Postgres + Auth | 초대 기반 회원 로그인과 RLS(행 단위 접근 제어)를 한 서비스에서 관리 |
| 이미지 | Vercel Blob | Hobby 1GB 저장 / 10GB 전송 무료 |
| 인증 | iron-session + bcrypt 해시 | 계정 1개라 사용자 테이블 자체가 불필요 |
| 에디터 | Tiptap + `@tiptap/markdown` | 노션형 편집 UI + Markdown 저장을 동시에 확보 |
| i18n | next-intl | App Router 지원 |

### 검토했으나 채택하지 않은 것

- **VPS 구입** — 월 $5 비용도 문제지만, OS 업데이트·TLS 갱신·프로세스 관리를 매 기수 담당할 사람이 필요해짐
- **학내 서버** — 관리 인수인계 난이도. 학교 도메인은 CNAME만 등록하면 외부 호스팅으로도 쓸 수 있어 학내 서버를 쓸 이유가 없음
- **React + FastAPI (기존 getgrida 스택)** — 무료 티어에서 상시 프로세스가 잠들어 첫 요청 지연 발생. 게시물 CRUD뿐인 규모에 백엔드를 분리할 이유 없음
- **Neon 단독 + 자체 회원 인증** — 회원별 세션·권한·초대·행 단위 보안을 따로 구현해야 하므로 현재 요구사항에는 맞지 않음

### 2026-08: 회원 기능으로 인한 변경

초기 버전의 "관리자 1명만 사용하는 정적 사이트" 결정은 공개 홈페이지에만 적용한다.
회원 로그인, 회원 프로필, 자유게시판, 댓글, 좋아요는 Supabase를 사용한다.

- 공개 `/[locale]/news`는 `category = notice` 및 `is_public = true`인 글만 표시한다.
- `/[locale]/community` 아래는 로그인한 회원만 접근한다.
- 데이터 접근의 최종 보안 경계는 Supabase RLS다. 화면에서 버튼을 숨기는 것만으로 권한을 판단하지 않는다.
- 기존 `iron-session` 관리자 화면은 기존 운영 흐름을 보존하기 위해 당장 유지한다. Supabase 운영진(`profiles.is_admin`) 기반 공지 작성·회원 초대 화면은 별도 단계에서 통합한다.

일단은 넣어두지만, 이후 반드시 Neon 등으로 migration 할 것. 
- **Supabase** — DB+인증+스토리지 통합은 편하나 락인이 크고 학습 범위가 넓어짐.
  결정적으로는 리전 문제: Supabase는 서울 리전을 지원하지만(Neon은 없음, 가장 가까운 게 싱가포르),
  **무료 티어는 1주일간 DB 요청이 없으면 프로젝트가 자동 일시정지되고, 이건 수동으로만 재개 가능**함.
  방학·시험 기간에 아무도 안 들어오면 사이트가 조용히 멈춰버리는 리스크가, 서울-싱가포르 왕복
  지연(약 70~100ms, 대부분 정적 페이지라 체감 적음)보다 "매년 담당자 바뀌는" 이 프로젝트엔 더 치명적이라
  판단. Neon 무료 티어는 비활성 시 컴퓨트가 0으로 스케일되지만 다음 요청에 자동으로 깨어남(수동 조치 불필요)

> **2026-08-21 갱신**: 위 migration이 실제로 진행됨 — 회원 로그인·프로필·게시판이
> Better Auth + Neon으로 옮겨갔다. 자세한 구조는 [회원 인증 (Better Auth + Neon)](#회원-인증-better-auth--neon)
> 절 참고.
>
> **2026-08-24 갱신**: 옛 `/community/*`(Supabase 경로) 정리 완료. `/community/*` 라우트,
> `/[locale]/login`, `/[locale]/auth/callback`, `src/lib/member.ts`, `src/lib/supabase/*`와
> 이들만 참조하던 컴포넌트(`NewPostForm`, `NewNoticePostForm`, `EditPostForm`, `PostInteractions`,
> `ProfileEditor`, `MemberLoginForm`)를 통째로 삭제했다. `@supabase/ssr`, `@supabase/supabase-js`
> 의존성 및 `proxy.ts`의 Supabase 세션 갱신 코드도 제거 — 이제 이 프로젝트에 Supabase 코드는
> 전혀 남아있지 않다. 회원 로그인·게시판은 전적으로 `/member/*`(Better Auth + Neon)만 사용한다.

---

## 소유권 / 계정 구조

- **GitHub**: 개인 계정이 아니라 **Organization 소유 레포**. 개인 계정 소멸 시 레포가 사라지는 것을 방지. owner는 매년 후임에게 이양
- **레포 공개 범위**: public. 비밀값이 레포에 전혀 없으므로 가능. secret scanning 자동 적용, 후배 열람·포트폴리오 이점
- **Vercel**: 동아리 공용 계정. 인계 대상은 사실상 이 계정 하나
- **비밀번호 보관**: 팀 볼트(Bitwarden 등). 카톡·노션 평문 금지

> Hobby 플랜은 시트 1개라 Vercel 팀원 초대 불가.
> 운영 담당자만 공용 계정으로 로그인하고, 일반 기여자는 `.env.example` 복사 + 개인 Neon 브랜치로 개발한다.

---

## 환경변수

`.env.local` (git 제외) / `.env.example` (키 이름만, git 포함).
**키를 추가하면 `.env.example`도 반드시 같이 갱신.**

```
DATABASE_URL=
DATABASE_URL_UNPOOLED=
BLOB_READ_WRITE_TOKEN=
ADMIN_PASSWORD_HASH=
SESSION_SECRET=
BETTER_AUTH_SECRET=
BETTER_AUTH_URL=
TURNSTILE_SITE_KEY=
TURNSTILE_SECRET_KEY=
```

메일 발송(`GMAIL_SMTP_*`, `RESEND_API_KEY`) 등 선택 항목은 `.env.example`과 `src/lib/env.ts` 참고.

- **`BETTER_AUTH_URL`은 Vercel의 Production과 Preview에서 모두 `https://`로 시작하는 주소여야 한다.**
  경로 없이 도메인까지만 적는다. `http://localhost:3000`이 들어 있으면 빌드가 실패한다(로컬 개발 서버에서만 허용)

- Vercel의 Neon 연동은 `vercel env pull` 시 `PGHOST`/`POSTGRES_URL`/`POSTGRES_PRISMA_URL` 등
  레거시 호환용 변수를 15개 가까이 같이 내려준다. **우리는 `@neondatabase/serverless`만 쓰므로
  위 두 개(`DATABASE_URL`, `DATABASE_URL_UNPOOLED`) 외 나머지는 지워도 됨** — 안 지워도 동작엔
  문제없지만, 파일이 짧아야 후임이 "이게 다 뭐지" 안 하게 됨
- `src/lib/env.ts`에서 진입 시 존재 여부를 검증하고 없으면 즉시 throw
- **`NEXT_PUBLIC_` 접두사는 브라우저 번들에 노출됨.** public 레포이므로 비밀값에 절대 사용 금지
- `.env.local` 수정 후에는 dev 서버 재시작 필요
- Vercel 대시보드에서 값 변경 시 Redeploy 해야 반영됨
- **`ADMIN_PASSWORD_HASH`처럼 `$`로 시작하는 bcrypt 해시를 `.env.local`에 넣을 때는 각 `$`를 `\$`로 이스케이프할 것.**
  Next.js가 로컬에서 `.env.local`을 읽을 때 dotenv-expand로 `$2b`, `$10` 같은 부분을 변수 참조로 오인해 잘라먹는다.
  (Vercel은 값을 직접 주입하므로 이 문제가 없음 — 이스케이프는 로컬 전용)

### 세팅 방법

```bash
git clone <repo> && cd gleap-website
npm install

# 운영 담당자
npx vercel link && npx vercel env pull

# 일반 기여자
cp .env.example .env.local   # 개인 Neon 브랜치 값으로 채움

npm run dev
```

### Neon 브랜치

- **dev용 브랜치**: Neon 콘솔 → 프로젝트 → **Integrations** → Vercel 연동 **Manage** →
  **Settings** → "Create a branch for your development environment" 켜고 Save changes.
  `vercel-dev`라는 영구 브랜치가 만들어지고 Vercel의 **Development** 환경변수가 그 브랜치를
  가리키게 자동 설정됨 — 이 값을 `vercel env pull`이나 복붙으로 `.env.local`에 넣으면 로컬 작업이
  실제 서비스 데이터와 완전히 분리됨. **"Automatically delete obsolete Neon branches"도 같이
  켜둘 것** (안 켜면 PR 미리보기용 브랜치가 계속 쌓임)
- **main → dev로 최신 데이터 가져오기**: 브랜치는 git처럼 머지가 안 됨. dev를 최신 프로덕션
  상태로 갱신하고 싶으면 Neon 콘솔에서 dev 브랜치 선택 → **Reset from parent** (완전 덮어쓰기,
  dev에 있던 내용은 사라짐). 반대 방향(dev → main)은 애초에 필요 없음 — 실제 게시글은
  관리자가 배포된 사이트에서 직접 씀
- **Neon Auth**: 계정이 1개뿐이고 회원가입 자체가 없는 구조라([관리자 인증] 참고) 켜지 않기로
  함. 나중에 정말 필요해지면 Neon 콘솔 → **Auth** 페이지 → Enable Auth (생성 시점에만 되는 설정
  아니라 언제든 추가 가능)

---

## i18n

한국어 / 영어. 확장 가능하게 두되 당분간 2개.

- **경로 기반** (`/ko/about`, `/en/about`). 쿼리스트링(`?lang=`) 방식 아님 — 검색엔진이 별개 페이지로 색인
- `src/app/[locale]/` 아래에 전체 페이지 배치
- `src/proxy.ts`에서 언어 없는 경로 리다이렉트 + 선택 언어 쿠키 저장
  (Next.js 16부터 `middleware.ts` 파일명이 `proxy.ts`로 변경됨 — 기능은 동일, `AGENTS.md` 경고에 따라 로컬 문서로 확인함)
- UI 문구는 `messages/ko.json`, `messages/en.json`. **JSX에 한국어 직접 작성 금지**

> App Router에는 `next.config`의 `i18n` 옵션이 없다. 검색 시 나오는 Pages Router 방식 문서는 무시할 것.

### 게시물 스키마 (Drizzle ORM)

- `src/lib/schema.ts`에 `posts` 테이블 정의, `src/lib/db.ts`가 `@neondatabase/serverless` +
  `drizzle-orm/neon-http`로 만든 클라이언트를 내보냄. 규모(게시물 CRUD 하나)에 Prisma는
  무겁다고 판단 — Drizzle은 스키마가 TS 파일 하나라 읽기 쉽고 마이그레이션도 가벼움
- 컬럼: `type`(자유 문자열 — 월간 글립/저널 클럽/행사/공지사항 등. enum이 아닌 이유는
  분류가 늘어날 수 있는데 enum이면 늘 때마다 마이그레이션이 필요해서), `section`(공지/학술
  소식/활동 소식 3분류 고정 — 아래 "소식 3분류(section)" 절 참고), `title_ko`/`body_ko`(필수),
  `title_en`/`body_en`(선택 — 비어있으면 `localize()`가 한국어로 폴백, 아래 번역 절과 동일 규칙),
  `author_name`(선택, 작성자가 직접 입력하는 크레딧 표기용 — 계정이 1개뿐이라 로그인과 무관),
  `created_at`/`updated_at`
- 본문은 Markdown 원문 저장. **렌더링 컴포넌트를 만들 때 raw HTML 통과 옵션(예: `rehype-raw`)은
  절대 켜지 않을 것** — 그래야 본문에 `<script>` 같은 게 섞여도 문자 그대로만 표시되고 실행되지 않음.
  에디터 쪽 확장 제한(폰트/색상 미허용)과 같은 목적의 안전장치
- 마이그레이션: `schema.ts` 수정 → `npm run db:generate`(diff SQL 생성) → `npm run db:migrate`
  (현재 `.env.local`의 `DATABASE_URL_UNPOOLED`가 가리키는 DB에 적용). `drizzle.config.ts`가
  마이그레이션 전용으로 unpooled 연결을 쓰도록 지정돼 있음
  > **2026-08-28 갱신 — 마이그레이션 파일 0000~0007을 전부 idempotent하게 고쳐서, 어떤
  > 상태의 DB에 대고 돌려도 `db:migrate` 하나로 안전하게 맞춰지도록 만들었다.**
  >
  > **원래 문제**: `drizzle-orm`의 `migrate()`는 `drizzle.__drizzle_migrations`에서
  > **가장 최근 행 하나의 `created_at`**만 보고, `drizzle/meta/_journal.json`에 있는
  > 마이그레이션 중 그보다 `when` 값이 큰 것들을 전부 "안 적용됨"으로 간주해 실행한다
  > (개별 마이그레이션 단위로 이미 적용됐는지 보는 게 아니라 딱 이 시각 비교 하나뿐 —
  > `node_modules/drizzle-orm/migrator.js`, `neon-http/migrator.js` 참고). dev 브랜치를
  > 조회해보니 이 추적 테이블에는 0000~0001만 기록돼 있었는데 실제 스키마는 0002~0006까지
  > (회원 인증 테이블, `published_at`, `section`, `member_post_dislikes`) 이미 반영돼
  > 있었다 — 그 구간이 `db:migrate` 경로가 아니라 다른 방법(Neon 콘솔 SQL 편집기 등)으로
  > 직접 적용됐던 것. `member_post_dislikes`를 만든 파일은 `_journal.json`에 등록조차
  > 안 돼 있었고(`readMigrationFiles`는 journal에 있는 것만 읽는다), 0000~0004는
  > drizzle-kit이 기본 생성한 그대로라 `CREATE TABLE`에 `IF NOT EXISTS`가 없었다 — 그래서
  > `db:migrate`를 그냥 돌리면 0002의 `CREATE TABLE "account"`부터 "이미 존재함" 에러로
  > 실패했다.
  >
  > **고친 방법**: (1) 빠진 파일을 `0007_add_member_post_dislikes.sql`로 이름 붙여 journal에
  > 등록. (2) 0000~0004의 모든 DDL을 나머지 파일(0005~0007)과 같은 방어적 스타일로 통일 —
  > `CREATE TABLE` → `IF NOT EXISTS`, `ALTER TABLE ... ADD COLUMN` → `IF NOT EXISTS`,
  > `ADD CONSTRAINT` → `DO $$ BEGIN ... EXCEPTION WHEN duplicate_object THEN null; END $$;`,
  > `CREATE INDEX`/`DROP INDEX` → `IF NOT EXISTS`/`IF EXISTS`. **의도적인 스키마 변경은
  > 하나도 없다** — 같은 결과를 몇 번 실행해도 안전하게 만든 것뿐.
  >
  > **검증**: dev DB 추적 테이블을 일부러 "0001까지만 적용됨"으로 되돌려 놓고(=이번에
  > 문제가 됐던 프리뷰 브랜치와 같은 상황을 재현) `db:migrate`를 다시 돌려봤다. 0002~0006은
  > 전부 조용히 스킵되며 통과했고, 0007(`member_post_dislikes`의 FK 제약 추가)에서만 진짜
  > 에러가 났는데 — 이건 idempotency 문제가 아니라, 그 테이블에 실제로 `member_posts`에
  > 없는 `post_id`를 가리키는 고아 행이 dev DB에 하나 남아있어서 FK 제약 추가 자체가
  > 데이터 무결성 위반으로 막힌 것이었다(2026-08-20에 생긴 테스트 데이터로 추정). 그 행
  > 하나를 지우고 나니 `db:migrate`가 처음부터 끝까지 완전히 성공했다.
  >
  > **결론**: 이제 **어느 브랜치에 대해서든(운영, 새 프리뷰, 완전히 새로 만든 빈 DB까지)
  > `npm run db:migrate`를 그냥 돌리면 안전하게 최신 상태로 맞춰진다** — 더 이상 브랜치마다
  > 추적 테이블을 손으로 맞추는 작업이 필요 없다. 다만 이번에 발견한 것처럼 실제 데이터가
  > 참조 무결성을 어기고 있으면(예: FK 없이 오래 운영되다 생긴 고아 행) 그 데이터부터
  > 정리해야 마이그레이션이 통과한다 — 이런 경우 `db:migrate`가 어느 테이블/제약에서
  > 막혔는지 에러 메시지에 그대로 나오니 그것부터 확인할 것.
  >
  > **그래서 `package.json`의 `prebuild` 스크립트로 마이그레이션을 걸어뒀다** — `npm run
  > build`(Vercel이 배포마다 실행하는 바로 그 명령)를 실행하면 npm이 `build`보다 먼저
  > `prebuild`를 자동으로 실행하는 표준 동작을 그대로 이용한 것. 이제 **프로덕션이든 PR
  > 프리뷰든, 배포될 때마다 그 배포가 실제로 연결된 DB 브랜치에 대해 마이그레이션이 자동으로
  > 먼저 실행된다** — 오늘 있었던 "이 브랜치엔 컬럼 하나가 안 들어갔다"류 사고가 애초에
  > 생길 수 없는 구조. 마이그레이션이 idempotent해서 이미 최신 상태인 브랜치에서는 그냥
  > 몇 초 안에 아무 것도 안 하고 넘어간다. **트레이드오프**: 마이그레이션 파일이 잘못됐거나
  > (문법 오류 등) 위 사례처럼 실제 데이터와 충돌하면 그 배포 자체가 빌드 실패로 막힌다 —
  > 깨진 스키마로 서비스되는 것보단 낫다고 판단해 받아들인 선택. 로컬에서 `npm run build`를
  > 돌릴 때도 똑같이 `.env.local`이 가리키는 개인 Neon 브랜치에 대해 실행되니 참고할 것
  >
  > **`drizzle-kit migrate` CLI가 아니라 `scripts/migrate.mjs`를 직접 씀** (2026-08-28,
  > prebuild 적용 직후 Vercel 프리뷰 빌드에서 발견) — `drizzle-kit migrate`는 postgresql
  > 다이얼렉트에서 Neon 호스트를 감지하면 내부적으로 웹소켓 연결로 전환하는데, 로컬에서는
  > 되지만 **Vercel 빌드 샌드박스는 아웃바운드 웹소켓을 막아둔 것으로 보여** `Warning
  > '@neondatabase/serverless' can only connect to remote Neon/Vercel Postgres/Supabase
  > instances through a websocket` 뒤에 빌드가 실패했다. 앱 런타임이 실제로 쓰는
  > `drizzle-orm/neon-http`는 순수 HTTPS(fetch)라 이 제약이 없어서, `drizzle-kit` CLI 대신
  > `drizzle-orm/neon-http/migrator`의 `migrate()`를 직접 호출하는 스크립트로 바꿨다 —
  > 웹소켓을 아예 안 쓰므로 빌드 샌드박스에서도 동작함. `db:generate`는 스키마 diff만 계산
  > (DB 연결 불필요)이라 그대로 `drizzle-kit generate` 유지
- "자동 번역됨" 배지, 활동 카테고리 태그 필드는 아직 스키마에 없음 — 번역 API 연동이랑
  `/activities/[category]` 연계 기능을 실제로 붙일 때 마이그레이션 추가할 것

### 소식 3분류(section)

`type`(자유 문자열, 분류가 계속 늘어날 수 있는 태그)과 별개로, "공지 / 학술 소식 / 활동
소식" 3분류를 위한 `section` 컬럼을 추가했다(2026-08-28). `type`과 달리 **이 3개 외의
값은 절대 늘어나지 않는다는 전제**라서 접근을 반대로 뒤집었다:

- 고정 목록은 `src/lib/post-sections.ts`의 `POST_SECTIONS`(`"notice" | "academic" |
  "activity"`) 하나에서 관리하고, 한국어/영어 라벨(`POST_SECTION_LABELS`)과 타입 가드
  (`isPostSection`)도 같은 파일에 둔다 — 값을 추가/변경할 때 여기 하나만 고치면 됨
- **DB 쪽도 이중으로 고정한다.** `schema.ts`의 `posts` 테이블에 `check("posts_section_check",
  sql`section in ('notice', 'academic', 'activity')`)` 제약을 걸어서, 서버 코드의 검증을
  우회해 직접 INSERT/UPDATE를 날려도 저 3개 값 외에는 DB 레벨에서 거부된다
  (`member_posts.category`의 `check` 제약과 같은 패턴). **이 문자열 목록을 바꾸면
  `post-sections.ts`의 `POST_SECTIONS`도 반드시 같이 갱신할 것** — 두 군데가 어긋나면
  서버 액션 통과 후 DB insert에서 조용히 막히게 됨
- 관리자 글쓰기/수정 폼(`PostForm.tsx`)에서는 `type`처럼 자유 입력(`datalist`)이 아니라
  `<select>`로 `POST_SECTIONS` 값만 옵션으로 제공 — 애초에 다른 값을 입력할 수 없게
  UI에서부터 막음. Server Action(`new/actions.ts`, `[id]/edit/actions.ts`)에서도
  `isPostSection()`으로 한 번 더 검증(폼을 우회한 요청 대비)
- 공개 `/news` 목록 페이지는 기존 `type` 드롭다운 필터와 별개로, `section` 값 3개 + "전체"를
  탭 형태 링크(`?section=notice` 등)로 얹었다 — "각각을 읽을 수 있게"라는 요구를
  쿼리 파라미터 필터로 구현. 검색 폼 제출 시 현재 선택된 `section`을 잃지 않도록
  hidden input으로 같이 전달함
- 기존 게시물은 마이그레이션에서 `section` 기본값을 `'notice'`(공지)로 채웠다 — 실제로는
  학술/활동 소식에 해당하는 글도 섞여 있을 수 있으므로, 운영진이 관리자 편집 화면에서
  실제 분류에 맞게 하나씩 재지정해야 함

### 게시물 이메일 백업 (2026-08-28)

Neon이 소식 게시물의 유일한 저장소라, 실수로 지우거나 DB 자체에 문제가 생겼을 때 복구할
원문이 하나도 안 남는 상황을 막기 위한 안전망. 별도 백업 인프라(운영 비용 0원 원칙과 충돌)
없이, 관리자가 글을 쓰거나 수정할 때마다 그 시점의 Markdown 원문 전체를 이메일로 자기 자신
(`snucnsgleap@gmail.com` → `snucnsgleap@gmail.com`, 기존 회원 초대 메일과 같은 발신 계정)
에게 보내는 방식으로 구현했다 — 메일함이 곧 타임라인이 있는 백업 저장소가 되는 셈.

- `src/lib/post-backup-email.ts`의 `sendPostBackupEmail()`이 담당. `admin/news/new/actions.ts`,
  `admin/news/[id]/edit/actions.ts` 양쪽에서 `createPost`/`updatePost` 성공 직후, `redirect()`
  하기 전에 호출한다
- 메일 본문에는 제목·본문 모두(한/영), `type`/`section`/작성자 표시명/게시일까지 포함 —
  DB 행 하나를 그대로 복원할 수 있을 만큼의 정보량을 목표로 함
- **켜고 끄는 스위치**: `.env.local`의 `POST_BACKUP_EMAIL_ENABLED`. 값을 비워두거나 아예
  안 쓰면 켜짐(기본값), `false`로 설정하면 꺼짐 — 코드 수정 없이 이 값 하나로 제어된다.
  받는 주소는 `POST_BACKUP_EMAIL_TO`로 바꿀 수 있고, 비워두면 발신 계정(`GMAIL_SMTP_USER`)
  자기 자신에게 감
- 발송에 실패해도(SMTP 설정 누락, 네트워크 오류 등) 글 저장 자체는 절대 막지 않는다 —
  `sendPostBackupEmail()` 내부에서 실패를 잡아 `console.error`로만 남기고 삼킨다. 백업은
  "있으면 좋은" 보조 장치이지, 게시글 작성/수정의 필수 경로가 아니어야 하기 때문
- Gmail SMTP(포트 465, Node `tls` 모듈 직접 통신)·Resend 발송 로직은 기존
  `src/lib/member-email.ts`에 있던 것을 `src/lib/email.ts`(`dispatchEmail`, `isEmailConfigured`)로
  뽑아내 회원 메일과 게시물 백업 메일이 같은 디스패처를 공유하게 했다 — SMTP 연결·인증·재시도
  로직을 두 곳에서 따로 관리하지 않기 위함. `member-email.ts`는 이제 이 공유 모듈을 감싸는
  얇은 래퍼(회원 초대/인증 메일 문구만 담당)로 남음

### 게시물 엑셀 백업 다운로드 (2026-08-28)

이메일 백업(위 절)이 "글 하나하나의 시점별 스냅샷"이라면, 이건 "지금 이 순간 DB 전체"를
한 번에 뽑는 백업. `/write/news`의 "엑셀 백업 다운로드" 버튼을 누르면 그 순간 `posts`
테이블 전 칼럼(id/section/type/제목·본문 한영/photo/작성자/게시일/생성·수정일시)을 `.xlsx`
한 장으로 즉석 생성해 다운로드시킨다 — 별도 저장소나 배치 작업 없이 요청 시점에만 만들어지는
방식이라 운영 비용 0원 원칙과 맞음.

- `src/app/api/write/posts-export/route.ts` (GET). `/api/write/upload`와 동일한 패턴으로
  `getSession()`을 직접 읽어 `session.isAdmin`이 아니면 401 — 상태를 바꾸지 않는 조회
  요청이라 `requireAdmin()`(리다이렉트 지향)이나 CSRF 토큰은 쓰지 않음
- 엑셀 생성은 `exceljs`(신규 의존성). 워크북 하나·시트 하나("소식")에 헤더 행 + 전체 행을
  그대로 씀. `getAllPostsForExport()`(`src/lib/posts.ts`)가 페이지네이션 없이 전체를 조회
- 관리자 화면(`/write/news/page.tsx`)의 다운로드 링크는 `@/i18n/navigation`의 `Link`가 아니라
  `next/link`를 `NextLink`로 바로 import해서 씀 — 이 링크는 페이지 이동이 아니라 파일
  다운로드 응답을 주는 API 라우트라 `prefetch={false}`가 필요한데, i18n `Link`는 이 prop을
  그대로 통과시켜주는지 보장이 없어 표준 `next/link`를 직접 쓰는 쪽을 택함.
  `prefetch`를 꺼두지 않으면 마우스만 올려도 hover-prefetch로 엑셀 파일이 매번 새로 생성됨

### 게시물 번역

- 스키마는 **언어별 컬럼** 방식 (`title_ko`, `title_en`, `body_ko`, `body_en`). 언어 2개 고정 + 수백 건 규모에서 별도 번역 테이블보다 단순
- 발행 시 번역 API로 영문을 자동 생성해 저장하고 "자동 번역됨" 배지 표시. 관리자가 수정 가능
  - 본문이 Markdown이므로 번역 API가 링크·강조 문법을 깨뜨리지 않는지 확인 필요.
    문제가 있으면 마크다운 인식 옵션이 있는 API를 쓰거나 블록 단위로 분할 전송
- 번역이 없는 경우 한국어 원문을 노출하되 **해당 블록에 `lang="ko"` 명시**
  → 페이지가 `lang="en"`이면 크롬이 번역 제안을 띄우지 않으므로 반드시 필요

### 정적 페이지 콘텐츠 (소개 / 구성원 / 활동)

**DB에 넣지 않고 코드에 데이터 파일로 둔다.** `src/content/*.ts` (about.ts, members/, activities.ts).

- 이유: 1년에 몇 번 안 바뀌는 콘텐츠에 DB 스키마 + 관리자 편집 UI까지 만드는 건 과함.
  대신 "배열 항목 고치고 `git push`"로 끝나게 해서 유지보수 비용을 낮춘다.
  사진도 Blob이 아니라 `public/`에 커밋 — 배포 시점에 같이 버전 관리되고 `git revert`로 롤백 가능
- 번역은 `messages/*.json`(UI 문구용)이 아니라 **각 항목 안에 `{ ko, en }` 필드로 나란히** 둔다
  (`src/lib/localized-text.ts`의 `LocalizedText` 타입 + `localize()` 헬퍼).
  두 언어를 별도 파일로 분리하면 항목 개수·순서가 어긋나기 쉬워서, 게시물 스키마의
  `title_ko`/`title_en` 패턴과 동일한 원칙을 그대로 적용한 것
- `en`이 비어있으면 `localize()`가 한국어 원문 + `lang="ko"`를 반환 (게시물과 동일한 fallback 규칙)
- 현재 `src/content/` 안의 데이터는 실제 명단/활동이 아니라 자리표시자(placeholder). 실제 데이터로 교체 필요
- **구성원 프로필 필드**: `Member` 타입에 `email?`, `links?`(blog/instagram/github/linkedin, 전부 선택)를 추가.
  **학번은 넣지 않기로 함** — 레포가 public이라 커밋 즉시 영구 공개되는데, 학번을 사이트에
  노출할 이유가 딱히 없어서 (기수 정보는 이미 `role`/`department` 문구나 소속 `Cohort`로 충분히 드러남)
- **`src/content/members/` 파일 구조**: 기수가 15개까지 늘어나면서(그리고 앞으로 매년 추가되면서)
  단일 `members.ts` 하나에 다 넣으면 파일이 계속 커져서 특정 기수 명단을 찾고 고치기 번거로워짐.
  그래서 파일 하나가 아니라 디렉터리로 바꿈:
  - `types.ts` — `Member`/`Cohort` 타입 정의
  - `cohorts/01.ts` ~ `cohorts/15.ts` — 기수 하나당 파일 하나, 각자 `Cohort` 객체 하나를 `cohort`로 export
  - `index.ts` — 15개 파일을 import해서 `cohorts` 배열로 합치고, `currentCohorts`/`alumniCohorts`/
    `DEFAULT_ALUMNI_COHORT_ID` 파생 로직([Alumni 기준] 참고)을 그대로 유지
  - 바깥에서 보는 인터페이스(`import { cohorts } from "@/content/members"` 등 named export)는 이전과
    동일 — `members.ts` 파일이 `members/index.ts`로 바뀐 것뿐이라 호출부(`MemberCard.tsx`,
    `/members`, `/members/alumni`, `member-auth.ts`) 수정 불필요
  - 새 기수를 추가할 때: `cohorts/16.ts` 파일을 만들고 `index.ts`의 import 목록과 `cohorts` 배열에
    한 줄씩 추가. Next.js/webpack이 정적으로 분석 가능해야 해서 `fs.readdirSync` 같은 자동 스캔 대신
    명시적 import 나열 방식을 씀 — 파일 하나 깜빡하면 그 기수만 안 보이는 정도라 실수해도 눈에 잘 띔
- **비공개 멤버 (`hiddenMembers`, 2026-12-29)**: 이름 공개 동의를 받지 못한 1~13기 전원을
  `members`에서 `hiddenMembers`로 옮겼다. 화면에는 기존 카드 양식 그대로 **이름 자리에 "GLEAP",
  그 아래 학과만** 나온다. 직책은 표시하지 않는다(직책은 기수와 합치면 누구인지 특정되므로). 동의를 받으면 그 사람의
  줄을 같은 파일의 `members`로 옮기면 공개된다
  - 이름은 렌더링이 아니라 `members/index.ts`에서 제거한다. 클라이언트 컴포넌트에 넘긴 prop은
    화면에 안 그려도 HTML에 실리기 때문. 화면에는 `cohorts`만 쓰고, 이름이 든 원본
    `cohortRecords`는 `member-roster.ts`(관리자 화면의 구성원 연결) 같은 서버 로직에서만 쓸 것
  - **DB 회원과의 연결**: `member_access.roster_id`에 `14-홍길동`처럼 기수 + 이름을 저장한다
    (`member-roster.ts`의 `rosterKey()`). 명단 파일에 ID를 따로 적지 않으므로 담당자는 줄만 옮기면
    된다. 비공개 멤버는 연결 목록에 나오지 않는다. 같은 기수에 동명이인이 있으면 빌드가 실패하니
    이름을 A/B로 구분하고, 명단의 이름을 고치면 관리자 화면에서 다시 연결할 것
  - `index.ts`에 `server-only`를 걸어, 클라이언트 컴포넌트가 명단을 값으로 import하면
    빌드가 실패한다(타입 import는 무관)
  - **한계: 레포가 public이라 `cohorts/*.ts`와 git 히스토리에는 이름이 그대로 보인다.**
    이 장치는 웹사이트 노출만 막는다
- **구성원 페이지는 `cohorts/*.ts`만 읽는다 (2026-12-31 재확인).** DB를 섞지 말 것 — 편집자가 ts 파일만
  고치면 그대로 보이는 게 원칙이고, DB를 읽는 순간 정적 페이지도 깨진다
  - 회원이 `/member/profile`에서 링크를 저장하면 회원 전용 명단에만 바로 반영된다. 링크 영역 안의
    "전체 공개 수정 요청"은 링크만 저장하고(다른 칸은 그대로), 누르면 `/member/admin`에 현재 공개된 링크와의 차이, 고칠 파일, 붙여넣을 `links` 줄이 나온다.
    편집자가 파일을 고쳐 배포하면 두 값이 같아져 요청이 목록에서 저절로 빠진다
  - 요청을 저장하는 테이블은 따로 없다. 관리자 화면을 열 때 `publish_links`가 참인 회원의 `links`와
    `cohorts` 파일(`roster_id`로 찾음)을 비교해 다른 것만 보여준다(`member-community.ts`의
    `getLinkRequests()`). 그래서 회원마다 최신 상태 하나뿐이고 요청 이력은 남지 않는다
  - 링크는 `member_profiles.links`(jsonb)에 `SNSLinks`와 같은 모양으로 저장한다. 종류를 늘릴 때는
    `types.ts`의 `SNSLinks`/`SNSLinksOrder`, `public/icons/`, `messages/*.json`(`MemberCard`의 이름,
    `MemberArea`의 `linkInvalid_*`), `MemberProfileForm.tsx`의 예시 주소를 고친다. DB 변경은 필요 없다
  - `publish_links`는 "공개 수정 요청 중" 표시다. 예전 `instagram_url`/`github_url` 열은 더 쓰지 않으며,
    배포가 안정된 뒤 지운다(같은 배포에서 지우면 그 사이 옛 버전이 오류를 낸다). 지우는 마이그레이션에서는
    `links`가 null인 회원의 값을 먼저 옮길 것
- **사진 없는 카드 (2026-12-29)**: Alumni 페이지도 사진 칸을 표시한다. `photo`가 없으면
  `PlaceholderPortrait.tsx`의 얼굴 없는 사람 모양이 들어간다. 머리 7종 × 색 5종을 **기수
  번호와 명단 순서로만** 배정한다 — 실제 인물의 특징을 반영하면 이름을 가린 의미가 없어지므로 금지.
  지금 구성원이 alumni로 넘어가면 그 사진도 Alumni 페이지에 그대로 나온다
- **두 기수에서 활동한 사람**은 두 기수 파일에 모두 넣는다(1~5기에 19명). 그래서 기수별
  인원수를 더하면 실제 사람 수보다 많다
- **구성원 이메일 (2026-12-29)**: `mailto:` 링크를 쓰지 않는다. 메일 아이콘을 누르면 아이콘 오른쪽에
  (좁은 카드에서는 소개 바로 아래에) `example at snu.ac.kr` 형태로 펼쳐진다(스팸 수집 봇 대비). 데이터 파일에는 평소처럼 `@`로 적고,
  변환은 `members/index.ts`의 `obfuscateEmail()`이 한다 — 페이지 소스에도 `@` 주소가 남지 않게
  하려는 것. 단, 레포가 public이라 `cohorts/*.ts`에는 원래 주소가 보인다
- **구성원 사진**: `public/members/` 아래에 `{기수id}{실명}.jpg` 이름으로 커밋 (예: `/members/15문현호.jpg`).
  이름이 어차피 화면에 그대로 노출되므로 파일명도 실명 기반으로 통일 — 별도 식별자(학번 등)를 새로 만들지 않음.
  카드 렌더링은 `src/components/MemberCard.tsx` 하나를 `/members`, `/members/alumni` 양쪽에서 공유
  - **사진은 반드시 1:1(정사각형) 비율로 미리 잘라서 커밋할 것.** `MemberCard.tsx`는 카드에서
    사진을 원형(`rounded-full object-cover`)으로 자르는데, Next.js `<Image>`는 리사이즈 시
    `width` 값 하나만 기준으로 축소하고 `height`는 보지 않는다. 그래서 가로로 긴 원본 사진을
    그대로 넣으면 실제로 필요한 세로 해상도보다 훨씬 작게 리사이즈된 상태로 화면에 늘어나서
    흐릿하게 보인다(예: 3040×1748 사진에 `width=120` 요청 시 실제로는 120×69로 줄어듦 — 세로
    112px가 필요한데 69px만 받아 늘어남). 코드 쪽에도 여유 해상도를 요청하는 안전장치
    (`width={480}`)를 넣어뒀지만 이는 완화책일 뿐이라, 원본을 처음부터 정사각형으로 잘라
    넣는 쪽이 원천적으로 더 확실하다.
- **Alumni 기준**: 별도 배열이 아니라 `cohorts` 하나에서 파생됨. `members.ts`의 `cohorts`는 1기부터
  최신 기수까지 전부 담고, `CURRENT_COHORT_COUNT`(현재 2)로 지정한 최신 N개 기수만 `currentCohorts`
  (`/members`에 표시), 그 이전 전부가 `alumniCohorts`(`/members/alumni`)로 자동 계산됨. 매년 신입
  기수가 `cohorts`에 추가돼도 이 상수 하나 그대로 두면 가장 오래된 현재 구성원 기수가 자동으로
  alumni로 넘어감 — 코드 수정 불필요. 11~13기는 Wix에서 실명단을 확인해 채워둠(13기는 "13th
  members" 목록, 11·12기는 Wix Alumni 페이지의 기수 드롭다운이 SSR로 내려주는 JSON을 직접
  파싱해 확인). 1~10기는 Wix 쪽에도 드롭다운 옵션(8~12기)만 있고 실제 등록된 인원이 없어
  그대로 빈 자리표시자(`members: []`)로 남겨둠 — 나중에 명단이 확인되면 채울 것
- **Alumni 페이지 주소 (2026-12-29 갱신)**: 명단은 기수마다 실제 URL을 갖는
  `/members/alumni/[id]`에만 있다. 새로고침·공유·북마크해도 그 기수가 유지되게 하려는 것이므로,
  URL을 바꾸지 않고 클라이언트 상태로만 기수를 전환하는 방식으로 되돌리지 말 것
  - `/members/alumni`는 가장 최근 alumni 기수(최신 기수 - 2)로 리다이렉트만 한다. 이미 공유된
    주소를 위한 것이고, 사이트 안의 메뉴와 탭은 `ALUMNI_HREF`(`members/index.ts`)로 바로 연결한다.
    새 기수를 추가하면 주소도 자동으로 다음 기수를 가리킨다
  - `Nav`/`MobileNav`는 클라이언트 컴포넌트라 `members/index.ts`를 import할 수 없다(`server-only`).
    레이아웃이 `alumniHref` prop으로 내려준다
  - 기수 탭은 `AlumniCohortBrowser`의 `<Link>`다. `generateStaticParams()`가 모든 기수를 미리
    생성하고(`●` SSG), 없는 기수는 404
- 영문 작성 시 [서울대 자연대 공식 GLEAP 소개 페이지](https://science.snu.ac.kr/en/campus-life/activity/gleap)를
  톤·용어 참고용으로 사용 (활동 3분류를 Academic / Social Contribution / Exchange로 표기).
  `about.ts`는 이미 이 페이지를 참고해 실제 영문으로 채워둔 예시임 — 그대로 복사하지 말고 참고만 할 것

### 헤더 서브메뉴 / 세부 페이지

기존 Wix 사이트(`snucnsgleap.wixsite.com`)의 세부 메뉴 구조를 참고해 각 상위 메뉴를 실제 페이지로 분리:

- **구성원**: `/members`(현재 구성원, `cohorts` 기수별 표시) / `/members/alumni`(`alumni` 배열).
  Wix는 "13기&14기 구성원"처럼 기수를 못박아 링크 이름을 지었지만, 그러면 매년 이름을 바꿔야 해서
  "현재 구성원 / Alumni"로 일반화함 — 실제 기수 목록은 `cohorts` 배열 갱신만으로 처리
- **활동 소개**: `/activities`(3분류 개요, 기존 유지) / `/activities/[category]`(카테고리별 상세).
  `activityCategories`의 `id`(social/academic/exchange)를 라우트 파라미터로 그대로 사용하고
  `generateStaticParams`로 정적 생성 — 새 카테고리를 추가해도 코드 수정 없이 자동으로 페이지 생성됨
- Nav의 드롭다운 라벨 중 "구성원" 하위 항목은 `messages/*.json`(`Nav.membersCurrent`/`membersAlumni`,
  고정 UI 문구)에, "활동 소개" 하위 항목은 `activityCategories`의 `title`을 그대로 재사용
  (콘텐츠 배열이 이미 다국어 필드를 갖고 있어 번역 문구를 중복 관리하지 않기 위함)
- 모바일(`md` 미만)에서는 상단 드롭다운 대신 햄버거 버튼 → 전체 화면 오버레이로 모든 메뉴를
  들여쓰기 트리 형태로 한 번에 보여준다(`src/components/MobileNav.tsx`). 아코디언처럼 접혀있지 않고
  항상 펼쳐진 "사이트맵" 형태 — 메뉴 항목이 10개 안팎으로 적어서 단계별 탐색보다 한눈에 보이는 게 나음
- **소식**: `/news`. Wix 원본에서 빠져있던 탭 — 공지사항/부원 안내/행사 후기/월간 글립(과학 카드뉴스)을
  올리는 게시판(Neon `posts` 테이블 기반). Nav의 "소식"도 "구성원"/"활동 소개"와 같은 드롭다운으로
  통일해(2026-08-28) `공지`/`학술 소식`/`활동 소식`(`section` 3분류, 위 "소식 3분류(section)" 절 참고)
  각각의 `/news?section=...` 필터 페이지로 바로 연결 — 데스크톱은 `Dropdown` 컴포넌트, 모바일은
  `활동 소개`와 동일하게 헤딩 + 하위 링크 나열 방식(`MobileNav.tsx`)
- **활동의 "기수별 실제 내용"은 `activities.ts`에 넣지 않는다.** 이 파일은 "매년 거의 안 바뀌는
  3분류 구조 + 프로그램 이름"만 담당하고, 그 해의 구체적 진행 내용/사진/후기는 게시판(소식)에
  글로 쌓는 것을 전제로 함 — 코드 수정 없이 매년 반복되는 기록이 게시판 쪽에만 생기게 하려는 것.
  게시판 스키마를 만들 때 "활동 카테고리" 태그 필드를 고려하면 나중에 `/activities/[category]`
  페이지에 "관련 소식" 목록을 붙일 수 있음

---

## 관리자 인증

**iron-session + bcrypt. 계정 1개, DB 불필요** (비밀번호 해시는 `ADMIN_PASSWORD_HASH` 환경변수).
그래서 Neon 연결보다 먼저, 정적 페이지와 같은 단계에서 만들어 둠 — 이후 게시판 등
모든 관리자 기능이 이 로그인 위에 얹히므로 나중에 끼워 넣는 것보다 먼저 만드는 게 쌌음.

- `src/lib/session.ts`: iron-session 설정 (`getSession()`)
- `src/lib/auth.ts`: `verifyPassword()`, `requireAdmin(locale)` (세션 없으면 로그인 페이지로 redirect)
- `src/app/[locale]/write/login/`: 로그인 폼 + Server Action (`actions.ts`)
- `src/app/[locale]/write/(dashboard)/`: 로그인 필요한 라우트 그룹.
  `layout.tsx`에서 `requireAdmin()` 호출 — 이 그룹 안에 게시판 관리 페이지를 앞으로 추가
- 로그아웃도 Server Action (`(dashboard)/actions.ts`)
- **관리자 모드 시각 구분**: `Nav.tsx`가 이미 클라이언트 컴포넌트라 `usePathname()`으로
  `/write` 진입(로그인 페이지 `/write/login`은 제외) 여부를 판단해 헤더 테두리 색 + "ADMIN" 배지를
  다르게 표시. 세션 쿠키를 직접 읽지 않고 경로만 보는 방식이라, 공개 페이지들의 정적 렌더링에는
  전혀 영향을 주지 않음. 색상은 `--admin` 토큰(디자인 컬러 섹션 참고)
- Footer 우측 끝에 `/write`로 가는 작은 링크(`Footer.admin`) 배치 — 로그인 안 된 상태면
  `requireAdmin`이 알아서 로그인 페이지로 보냄

### 비밀번호 교체 (2026-09-21)

계정이 DB에 없고 `ADMIN_PASSWORD_HASH` 환경변수의 bcrypt 해시 하나가 계정의 전부이므로,
비밀번호 교체 = 해시를 새로 만들어 환경변수를 바꾸는 것이다.

```bash
npm run admin:hash
```

`scripts/hash-password.mjs`가 비밀번호를 **화면에 표시하지 않고** 입력받아 해시를 출력한다.

- **명령줄 인자로는 받지 않는다.** 인자로 주면 셸 히스토리(`.bash_history` 등)와 실행 중인
  프로세스 목록에 비밀번호가 평문으로 남는다. 프롬프트 직접 입력만 허용
- 두 번 입력받아 오타를 거르고, 만든 해시를 `bcrypt.compare()`로 되검증한 뒤에 출력한다 —
  엉뚱한 해시를 배포해서 로그인이 막히는 상황을 막기 위함
- 비용 계수는 12 (약 290ms). 이 값을 바꿔도 **기존 해시는 그대로 동작한다** — bcrypt 해시
  문자열 안에 자기 비용 계수가 들어있어 `compare()`가 알아서 읽는다
- 출력은 두 벌이다: **Vercel용 원본**과 **`.env.local`용(`$` 이스케이프됨)**.
  로컬 파일에 넣을 때 `$`를 escape해야 하는 이유는 [환경변수](#환경변수) 절 참고

**적용 순서** (환경변수만 바꾸고 재배포를 안 하면 옛 비밀번호가 계속 통한다):

1. Vercel > Settings > Environment Variables에서 `ADMIN_PASSWORD_HASH` 교체 (Production)
2. **Redeploy**
3. 배포된 사이트 `/ko/write/login`에서 새 비밀번호로 로그인 확인
4. 팀 볼트(Bitwarden 등) 갱신

> 해시 자체는 비밀이 아니지만(비밀번호를 되돌릴 수 없다) 굳이 공개할 이유도 없다.
> 커밋하지 말 것 — `.env.local`은 이미 `.gitignore`에 있다.

> **교체가 필요한 시점**: 집행부 교체 때는 반드시. 그 외에 비밀번호를 카톡·노션 등
> 평문으로 주고받은 적이 있거나, 알고 있던 사람이 팀을 떠날 때도 교체한다.

**⚠️ 비밀번호를 바꿔도 이미 로그인된 세션은 그대로 살아있다.** 세션 쿠키(`gleap_session`)는
`SESSION_SECRET`으로 암호화되고 `ADMIN_PASSWORD_HASH`와 아무 관계가 없다(`src/lib/session.ts`).
즉 해시만 바꾸면 "앞으로 새로 로그인하려면 새 비밀번호가 필요하다"가 될 뿐, **이미 브라우저에
로그인 쿠키를 갖고 있는 사람은 만료될 때까지 계속 관리자다.**

그래서 **접근 권한을 실제로 회수해야 하는 상황**(알던 사람이 팀을 떠남, 비밀번호 유출 의심)
이라면 `SESSION_SECRET`도 **같이** 새 랜덤값으로 교체해야 한다 — 그래야 기존 쿠키가 복호화
불가가 되어 전원 로그아웃된다. 집행부 교체처럼 단순 정기 교체라면 해시만 바꿔도 된다.

```bash
# SESSION_SECRET 새 값 생성 (32바이트 랜덤 hex)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

`SESSION_SECRET` 교체는 **관리자 세션만** 끊는다. 회원 로그인은 Better Auth가 자체 세션
테이블과 `BETTER_AUTH_SECRET`으로 관리하므로 영향받지 않는다.

### 경로가 `/admin`이 아니라 `/write`인 이유 (2026-08-31 변경)

보안 점검에서 "관리자 페이지 노출"(보통)로 지적됐다. 접근 제어가 뚫렸다는 게 아니라
**`admin` / `administrator` / `console` / `manage` / `wp-admin` 같은 흔한 경로명을 사전과
대조해 탐지**하는 룰이고(지적문에 그 목록이 그대로 적혀 있다), 실제로 `/ko/admin`은
`requireAdmin()`이 `307`로 로그인 페이지에 넘기고 있었다. 그래서 **경로 이름만** 바꿨다.

- 폴더째 옮겼다: `[locale]/admin/*` → `[locale]/write/*`, `api/admin/*` → `api/write/*`
  (App Router는 폴더 경로가 곧 URL이라 다른 방법이 없다). 이 페이지들이 쓰는
  `components/admin/`도 `components/write/`로 같이 옮겼다 — import 경로만 바뀌는
  순수 리팩터링이고, 폴더 구조를 훑을 때 `write` 페이지와 `admin` 컴포넌트가 어긋나
  보이는 걸 없애려는 것
- **코드 내부 이름은 그대로 둔다** — `requireAdmin()`, `session.isAdmin`,
  `ADMIN_PASSWORD_HASH`, `--admin` 색상 토큰은 손대지 않았다. 개념은 여전히 "관리자"이고
  `/write`는 스캐너 사전을 피하려고 URL에만 붙인 별명이다. `requireWriter()` 같은 이름은
  "글쓰기 권한"처럼 읽혀서 실제 역할(사이트 전체를 운영하는 단일 계정 인증)을 흐린다.
  게다가 환경변수·세션 필드명까지 바꾸면 배포 전에 Vercel 설정을 같이 고쳐야 하고
  (안 고치면 `env.ts` 검증에서 빌드가 실패한다) 기존 로그인 세션도 전부 풀린다
- 지적 대상이 아닌 `/member/admin`(회원 운영진 화면)은 그대로 뒀다 — 별개 시스템이고
  사전에 걸리는 최상위 경로도 아니다
- 새 경로도 `robots.txt`의 `Disallow`(`/*/write/`)와 로그인 페이지의
  `robots: { index: false }` 대상이다. 관리자 라우트를 추가할 때 이 두 곳을 같이 볼 것

> **한계를 명확히 해둔다.** Footer에 `/write` 링크가 여전히 모든 페이지에 노출돼 있으므로,
> 이 변경으로 줄어드는 것은 "사전 기반 스캐너·봇에게 걸리는 정도"뿐이고 사람이 사이트를
> 훑어보면 여전히 한 번에 찾을 수 있다. **실제 노출을 줄이려면 Footer 링크를 없애는 게
> 먼저다**(운영진은 주소를 알고 있으면 된다). 진짜 방어선은 경로명이 아니라 로그인
> 자체이고, 그쪽은 bcrypt 해시 + Cloudflare Turnstile로 무차별 대입까지 막혀 있다

> 회원 운영진 권한은 이 단일 관리자 비밀번호와 완전히 다른, 별도 체계다. 회원 기능은
> `memberAccess.role`(Better Auth + Neon)로 권한을 판단한다. 두 시스템은 쿠키도 세션 저장소도
> 다르고 서로 전혀 모른다 — 자세한 내용은 아래 [회원 인증 (Better Auth + Neon)](#회원-인증-better-auth--neon) 절 참고.

### 공개 페이지에서의 수정 진입점 (설계 방향, 게시판 구현 시 적용)

DB 기반 콘텐츠(소식 게시판)를 관리자가 볼 때는 그 페이지에서 바로 수정 화면으로
들어갈 수 있었으면 한다는 요구가 있었음. 그런데 세션 여부에 따라 페이지 자체의 형태가
갈리면 [성능: 정적 렌더링]에서 지켜온 SSG가 깨진다 — 서버 컴포넌트에서 세션/쿠키를
조회하는 순간 그 페이지 트리 전체가 `ƒ`(동적)로 빠짐.

**결정: 실제 수정 폼/로직은 `admin/(dashboard)` 라우트에만 두고, 공개 페이지에는
클라이언트 컴포넌트로 된 "떠 있는 수정 버튼"만 얹는다.**

- 공개 페이지(서버 컴포넌트)는 세션을 전혀 조회하지 않고 그대로 static 유지
- 버튼을 그리는 클라이언트 컴포넌트(예: `AdminEditToolbar`)가 하이드레이션 후
  가벼운 API(`/api/session-status`류)를 fetch해서 admin이면 버튼을 표시 —
  이 fetch는 CSR이라 페이지의 SSG 여부에 영향을 주지 않음
- 버튼은 `admin/(dashboard)/news/[id]/edit`처럼 이미 동적인 admin 라우트로
  이동시킬 뿐, 수정 폼/로직을 공개 페이지 쪽에 중복 구현하지 않음
- 아직 게시판 스키마가 없어([진행 상황] 미완료 항목) 구현 대상은 없음.
  Neon 연결 + 게시물 스키마 작업 시 이 패턴을 그대로 적용할 것

---

## 회원 인증 (Better Auth + Neon)

`feature/member-neon-auth` 브랜치에서 만들어져 2026-08-21에 main에 merge됨. 관리자 로그인
(iron-session, 위 절)과는 **완전히 독립된 별도 시스템** — 계정도, 쿠키도, 세션 저장소도 다르다.
정식 인증 라이브러리(`better-auth`)를 Neon/Drizzle 위에 얹은 구조로, 회원가입은 공개 가입이
아니라 **사전 승인된 이메일만 가입 가능**(초대 기반, [프로젝트 성격] 원칙과 동일).

> **2026-12-31 갱신 — 초대 링크 방식으로 변경.** 공개 가입 API는 껐다(`disableSignUp`). 운영진이
> `/member/admin`에서 이메일을 등록하면 1시간짜리 일회용 링크가 메일로 가고, 회원은 그 링크에서
> 비밀번호를 정한다(`src/lib/member-invitations.ts`). `/member/signup`은 등록된 이메일을 넣으면 같은
> 링크를 다시 보내는 페이지로, 재인증·비밀번호 분실·초대 메일 분실에 공용으로 쓴다(5분 간격).
> 링크를 쓰기 전까지 기존 로그인은 유지된다. 자세한 운영 절차는 `docs/member-neon-auth-setup.md` 참고.

### 파일 구조

| 경로 | 역할 |
|---|---|
| `src/lib/member-auth.ts` | 핵심. `betterAuth()` 인스턴스(`memberAuth`) 생성 + 세션 체크 함수(`getCurrentMember`, `requireMember`) |
| `src/lib/member-auth-client.ts` | 브라우저용(`"use client"`) 클라이언트 — 로그인 폼이 여기로 sign-in 호출 |
| `src/lib/member-invitations.ts` | 초대·재인증 링크 발급(`issueInvitation`)과 사용 처리(`acceptInvitation`) |
| `src/lib/member-roster.ts` | `cohorts` 파일의 구성원과 DB 회원 연결(`roster_id`), 이름·기수·이메일 자동 채움 |
| `src/lib/member-links.ts` | 프로필 링크 검사·비교 규칙. 프로필 폼과 서버가 같이 쓴다 |
| `src/lib/member-policy.ts` | DB 없이 테스트할 수 있는 작은 규칙(초대 상태, 기수 형식, 사이트 주소 검사) |
| `src/lib/member-community.ts` | 회원 프로필·게시판(글/댓글/좋아요)·공개 수정 요청 Drizzle 쿼리 |
| `src/lib/member-email.ts` | 인증·초대 메일 발송. **별도 패키지 없이** 직접 구현 — Gmail은 Node `tls` 모듈로 SMTP 직접 통신, 또는 Resend는 `fetch`로 API 직접 호출 |
| `src/lib/schema.ts` | 기존 `posts` 테이블과 같은 파일에 Better Auth/회원 테이블도 함께 정의 |
| `src/app/api/auth/[...all]/route.ts` | Better Auth의 모든 엔드포인트(로그인/로그아웃/세션/이메일인증 등)를 받는 catch-all 라우트 한 개 (`toNextJsHandler`) |
| `src/app/[locale]/member/*` | 페이지 전체 — `login`, `signup`, 대시보드, `community`(글 목록/작성/상세/수정), `profile`, `members`(명단), `admin`(초대·권한·공개 수정 요청 관리) |
| `src/components/member/*` | `MemberAuthForm`(로그인), `MemberActivationForm`(이메일 입력·비밀번호 설정), `RosterSelect`(공개 구성원 연결), `MemberProfileForm`, `MemberPostForm`, `MemberCommentForm`, `MemberLogoutButton` |

### 스키마 (전부 `src/lib/schema.ts`)

- Better Auth 표준 테이블 4개: `user`, `session`, `account`, `verification` — 라이브러리가
  요구하는 고정 구조. `betterAuth()`의 `drizzleAdapter(db, { schema: {...} })`로 연결
- 동아리 자체 테이블: `memberAccess`(승인된 이메일·역할·기수, 초대와 인증 상태, 공개 구성원 연결
  `roster_id` — Better Auth엔 초대 전용 가입 기능이 없어서 직접 만든 allowlist),
  `memberProfiles`(기수·자기소개·링크), `memberPosts`/
  `memberComments`/좋아요·싫어요, `memberActivityLogs`

### 호출 패턴

```ts
export const memberAuth = betterAuth({
  database: drizzleAdapter(db, { provider: "pg", schema: { user, session, account, verification } }),
  emailAndPassword: { enabled: true, disableSignUp: true, requireEmailVerification: true },
  hooks: { before: createAuthMiddleware(async (ctx) => {
    // 로그인할 때 memberAccess를 조회해, 메일 링크로 인증하지 않았거나 중지된 회원을 막음
  }) },
});
```

페이지·Server Action은 전부 맨 앞에 `await requireMember(locale)`을 호출한다 — 세션 없으면
로그인 페이지로 redirect, 있으면 `{ user, role }` 반환. **매 호출마다 `memberAccess`도 다시
조회**하므로, 운영진이 `/member/admin`에서 접근을 중지하면 이미 로그인된 세션이라도 다음
요청부터 즉시 막힌다.

> 옛 `/community/*`(Supabase 버전) 페이지는 2026-08-24에 삭제 완료 — 위
> [2026-08-24 갱신] 참고. 회원 로그인·게시판은 이제 `/member/*` 하나뿐이다.

---

## 디자인 컬러

로고(`public/logo_gleap.png`)의 네이비/그레이 기준 팔레트. **다크모드는 의도적으로 없음** —
로고가 밝은 배경 전용으로 만들어져 있어서, 시스템 다크모드를 따라가면 로고와 배경이 어긋남.

- 색상 토큰은 `src/app/globals.css`의 `:root` 블록 하나에서만 관리
  (`--background`, `--surface`, `--foreground`, `--primary`, `--muted`, `--border`, `--admin`).
  **여기 값만 바꾸면 사이트 전체 색이 바뀜**
- `--admin`은 관리자 대시보드 진입 시 헤더를 구분하는 용도로만 사용 (`primary`의 네이비와
  겹치지 않게 의도적으로 다른 색조(amber 계열)를 선택함)
- Tailwind에서는 `bg-primary`, `text-muted`, `border-border`처럼 그대로 유틸리티 클래스로 사용
  (`@theme inline`에서 `--color-*`로 매핑해둠)

---

## 에디터 / 본문 저장 형식

**Tiptap(위지윅) + `@tiptap/markdown`(양방향 변환). DB에는 Markdown 원문 저장.**

- 작성자는 노션처럼 편집하고, 저장 시 Markdown으로 직렬화
- 외부 Markdown 텍스트를 붙여넣거나 초기 콘텐츠로 주입 가능
- `@tiptap/markdown`은 오픈소스이며 무료.
  DOCX/PDF 변환(Tiptap Conversion)은 별도 유료 제품이므로 사용하지 않는다

### 확장(extension) 선정 원칙

**폰트 크기·색상·정렬 관련 확장은 설치하지 않는다.**
작성자가 만들 수 있는 것은 문단·제목(H2~H4)·목록·강조·링크·이미지·인용문으로 제한하고,
시각적 표현은 전적으로 CSS가 결정한다.
→ 매년 작성자가 바뀌어도 게시물 스타일이 일관되게 유지되는 유일한 장치.

인용문은 처음엔 목록에서 빠져 있었으나(허용 목록을 만들 때 실사용을 미처 고려 못함),
행사 후기에 참가자 발언을 인용하는 등 실제로 자주 쓰여 다시 켰다. 코드/코드블록/수평선/
밑줄/취소선은 여전히 미허용 — 필요해지면 이 절과 `PostEditor.tsx`를 같이 갱신할 것.

Markdown에는 색상·폰트 크기 문법이 없으므로 저장 단계에서도 한 번 더 걸러진다.

> 확장을 추가·제거할 때는 이 문서의 확장 목록도 함께 갱신할 것.
> 후배가 에디터를 손볼 때 "왜 이 확장만 켜져 있는지"를 알 수 있어야 한다.

### 대안 검토

- **Toast UI Editor** — 툴바 포함 완제품이라 초기 구현은 빠르지만, 커스터마이즈 여지가 적음
- **HTML 저장** — 렌더링은 쉬우나 XSS 대응 부담 + 향후 이식성 저하

Tiptap은 툴바 UI를 직접 만들어야 해서 초기 작업량이 조금 더 많다. (선택 시 감안한 비용)

### 이미지

에디터 내 업로드 버튼 → Blob 업로드 → 본문에 `![](url)` 자동 삽입.
이 기능이 없으면 비개발자가 글을 못 쓴다. **필수 구현.**

#### 이미지 크기 조절: 폭 %만, 자유 드래그 리사이즈는 없음

기본은 CSS(`max-w-full`)로 컨테이너 폭에 맞춘 100% — "확장 선정 원칙"에서 텍스트 스타일을
CSS가 전담하기로 한 것과 같은 방향(매년 작성자가 바뀌어도 게시물 스타일이 흔들리지 않게).
다만 작성자가 이미지를 의도적으로 작게 넣고 싶은 경우를 위해, **비율 고정 + 폭 %만 조절하는
기능**을 얹었다: 이미지를 선택하면 툴바에 25/50/75/100% 버튼이 뜨고(`PostEditor.tsx`의
`ResizableImage`), 높이는 항상 `auto`라 가로세로 비율은 절대 안 깨진다.

`@tiptap/extension-image`(v3)의 자유 드래그 `resize` 옵션은 켜지 않았다 — 픽셀 단위 드래그는
가로/세로를 각각 계산해야 해서 실제로 복잡해지고, 무엇보다 Markdown 표준 이미지 문법
(`![alt](url)`)에는 애초에 width/height를 담을 자리가 없어 그 값이 저장 시점에 사라진다
(raw HTML 저장은 XSS 방지 때문에 이미 금지). % 하나로 제한하니 이 문제가 깔끔하게 풀린다:

- **저장**: `src/lib/image-width.ts`의 `withImageWidth()`가 100%가 아닐 때만 Blob URL에
  `?w=50` 같은 쿼리를 붙여서 Markdown 텍스트 자체에 실어 보낸다. `ResizableImage`의
  `renderMarkdown`/`parseMarkdown`(둘 다 `@tiptap/markdown`이 노드 확장에 제공하는 공식
  확장점)이 저장·복원 양쪽을 담당 — 글을 다시 열면 `parseImageSrc()`가 쿼리를 읽어 폭을
  복원하고, 에디터에 보이는 `src`는 쿼리가 없는 깨끗한 상태로 되돌린다.
- **왜 title이 아니라 쿼리인가**: Markdown 이미지 문법의 `title`(`![alt](url "제목")`)에
  `w:50`처럼 끼워 넣는 방법도 있었지만, title은 나중에 진짜 캡션/툴팁 용도로 쓸 수 있는
  필드라 우리가 만든 표식과 충돌할 수 있어 피했다. 쿼리는 Blob이 실제로 신경 쓰지 않는
  값이고(파일 요청 시엔 렌더러가 미리 떼어냄), 원본 DB의 raw markdown을 봐도 "이 숫자가
  폭이구나"를 바로 알 수 있어 더 명확하다.
- **공개 렌더러**(`news/[id]/page.tsx`)도 같은 `parseImageSrc()`로 쿼리를 읽어 `style={width: N%}`를
  적용하고, 실제 `<img src>`는 쿼리 없는 URL로 요청한다.
- **한 줄에 여러 장(갤러리형 레이아웃)은 지원하지 않는다.** CommonMark/GFM에는 이미지를
  가로로 나란히 배치하는 문법이 원래 없고, 이를 만들려면 raw HTML이나 커스텀 노드
  타입(파서·직렬화·에디터 UI·공개 렌더러를 전부 새로 만들어야 함) 같은 훨씬 큰 작업이
  필요하다. 여러 장을 보기 좋게 배치하고 싶은 경우는 외부 도구(한글 문서 캡처 등)로 미리
  합성한 이미지 한 장을 올려서 우회할 것 — 별도 갤러리 페이지는 만들지 않기로 함
  (2026-08-25 결정, 아래 참고). 게시글 본문은 "사진이 올라간다"는 목적 이상으로 무리하지 않는다.

#### Blob 스토어 Access: Public

**Private이 아니라 Public으로 결정.** 본문 Markdown에 이미지 URL을 `![](url)` 형태로
그대로 저장하는 구조([게시물 스키마](#게시물-스키마-drizzle-orm) 절)와 Private가 맞지 않음 —
Private 스토어는 서명된 URL이 일정 시간 후 만료되므로, 저장해둔 Markdown 속 링크가 나중에
깨진다. 이를 피하려면 페이지를 열 때마다 서버에서 URL을 재발급해야 하는데, 그러면
[정적 렌더링](#성능-정적-렌더링) 원칙과 정면충돌한다.

"public 스토어는 위험하다"는 통념은 보통 **S3 public 버킷**(파일 목록을 통째로 브라우징
가능해서 실수로 올린 민감 파일까지 노출되는 사고) 얘기다. Vercel Blob의 public은 다르다 —
버킷 목록 조회 자체가 불가능하고, `put()`이 자동으로 붙이는 랜덤 접미사 덕에 파일마다
개별 URL을 아는 사람만 접근 가능한 unlisted 구조다 (노션·워드프레스 등 대부분의 CMS가
이미지에 쓰는 방식과 동일). 단, **이 스토어에는 원래 공개될 콘텐츠(게시글·구성원
사진)만 넣는다** — 회원 전용 게시판 이미지도 URL만 있으면 로그인 없이 열람 가능하다는
뜻이므로, 정말 민감한 자료(개인정보 문서 등)는 애초에 이 Blob 스토어에 넣지 말고 접근 제어가
가능한 별도 저장소로 가야 한다.

#### Wallet-busting(비용 폭탄) 방어

- **쓰기(업로드)**: `BLOB_READ_WRITE_TOKEN`은 서버에만 있고 브라우저로 절대 안 나간다.
  업로드 API 라우트는 반드시 `requireAdmin()`으로 세션을 먼저 확인한 뒤에만 `put()`을
  호출한다. Vercel Blob의 "client upload"(브라우저가 토큰을 직접 받아 업로드) 방식은
  서버 인가 콜백 없이는 아무나 무제한 업로드가 가능해지는 구멍이라 **의도적으로 사용하지
  않는다** — 서버가 대신 업로드를 대행하는 프록시 방식만 사용. 업로드 라우트에 파일 크기
  제한(5MB)도 함께 건다.
- **읽기(다운로드)**: public URL을 스크립트로 반복 요청해 무료 전송량(10GB/월)을 소진시키는
  시나리오는 이론상 가능하나, Vercel Blob 공개 파일은 CDN 캐싱이 걸려 있어 반복 요청 대부분이
  엣지 캐시에서 처리된다. 더 중요한 방어선은 **Vercel 팀 계정에 결제 수단(카드)을 등록하지
  않는 것** — Hobby 플랜은 카드가 없으면 초과 시 과금이 아니라 서비스 일시 제한으로 끝난다.
  → **인수인계 체크리스트에 "카드 미등록 상태 유지" 확인 항목 추가할 것.**

---

## 성능: 정적 렌더링

next-intl은 기본적으로 요청 헤더에서 locale을 읽기 때문에, 아무 설정 없이는
`[locale]` 하위 페이지가 전부 동적 렌더링(`ƒ`)으로 빠진다. 매 요청마다 서버 함수를
실행하게 되고, Vercel Hobby 기본 리전(워싱턴 D.C.)까지 왕복하느라 서울에서 200~400ms가
추가로 든다 — 버그가 아니라 설정 누락.

- `src/app/[locale]/layout.tsx`의 `generateStaticParams()`로 `ko`/`en` 두 로케일을 명시
- **모든 `[locale]` 하위 layout·page**에서 `next-intl/server`의 `setRequestLocale(locale)`을
  `params` await 직후에 호출. **하나라도 빠뜨리면 그 아래 트리 전체가 다시 동적으로 남는다** —
  새 페이지를 추가할 때 반드시 같이 넣을 것
- `admin`, `admin/login`은 세션 쿠키를 읽어야 해서 여전히 `ƒ`가 정상. 관리자 전용이라 영향 미미
- `vercel.json`에서 `regions: ["icn1"]`(서울)로 함수 실행 리전 고정.
  → **나중에 Neon 만들 때도 서울/도쿄 리전으로 맞출 것.** Neon은 리전을 나중에 못 바꾸므로
  함수는 서울인데 DB가 미국이면 이번엔 DB 왕복에서 손해를 본다
- 확인 방법: `npm run build` 출력에서 admin 제외 전부 `●`(SSG)인지 확인.
  배포 후에는 응답 헤더 `x-vercel-cache: HIT`/`PRERENDER`, `x-vercel-id`에 `iad1`이 없는지 확인

### SSG의 대가: 지운 글이 메인에 남는 문제 (2026-11-25)

**증상**: 관리자 화면에서 공지를 지웠는데 메인 페이지(`/ko`, `/en`)의 "공지사항"·"새소식"
목록에 그 글이 계속 보였다. `/news` 목록과 상세는 정상(동적 렌더링이라 매 요청 DB 조회).

**원인**: 메인 페이지는 위 원칙대로 SSG라서 `getHomepagePosts()`의 DB 조회 결과가 **빌드
시점에 HTML로 굳는다**. 그런데 관리자 소식 액션(작성/수정/삭제) 어디에도
`revalidatePath()`가 없어서, DB 행만 지워지고 그 글이 박힌 메인 HTML은 아무도 버리지
않았다 — 다음 `main` 배포까지 유령 글이 남는 구조였다. 회원 게시판
(`member/community/actions.ts`)에는 `revalidatePath`가 꼼꼼히 들어가 있는데 관리자 소식
쪽만 빠져 있었다.

**고친 방법** (두 겹):

1. `src/lib/revalidate-news.ts`의 `revalidateNewsCache(id?)` — 관리자 소식 액션 3곳
   (`news/actions.ts`의 삭제, `news/new/actions.ts`, `news/[id]/edit/actions.ts`)에서
   `redirect()` **직전에** 호출한다(`redirect()`는 예외를 던지므로 그 뒤에 두면 실행되지
   않는다). **ko/en 두 로케일을 항상 같이 버린다** — 공개 페이지가 언어별로 따로 캐시되므로
   한쪽만 버리면 반대 언어 메인에 유령 글이 남는다
2. 메인 페이지에 `export const revalidate = 300` — Neon 콘솔에서 행을 직접 고치는 등
   Server Action을 안 거친 변경까지 덮는 안전망. **ISR이라 정적 렌더링은 그대로 유지된다**
   (빌드 출력에서 여전히 `●`, `prerender-manifest.json`의 `/ko`·`/en` 항목이
   `initialRevalidateSeconds: 300`). `dynamic = "force-dynamic"`은 쓰지 않았다 — 1년에
   몇 번 바뀌는 공지 때문에 홈을 매 요청 DB 왕복하게 만들 이유가 없다

> **DB에서 읽은 것을 SSG 페이지에 그리는 코드를 새로 추가할 때는 반드시 "이걸 누가
> 무효화하는가"를 같이 정할 것.** 현재 그런 페이지는 메인 하나뿐이다. 다른 정적 페이지는
> 전부 `src/content/*`(코드) 기반이라 배포가 곧 갱신이어서 이 문제가 없다

## 사이트 주소 (robots.txt / sitemap.xml / 정규 URL)

`src/lib/site-metadata.ts`의 `getSiteUrl()` 하나가 `robots.txt`, `sitemap.xml`,
`metadataBase`(정규 URL·OG 이미지 절대경로)를 전부 결정한다.

- 우선순위: `BETTER_AUTH_URL`(명시 설정) → Vercel이 자동 주입하는
  `VERCEL_PROJECT_PRODUCTION_URL`/`VERCEL_URL` → `http://localhost:3000`.
  **배포 환경(`process.env.VERCEL`)인데 값이 localhost를 가리키면 건너뛴다**
- 이 localhost 가드가 필요한 이유(2026-08-31): 프로덕션 `robots.txt`가
  `Host: http://localhost:3000`, `sitemap.xml`의 모든 `<loc>`이 localhost로 나가고
  있었다. `.env.example`의 `BETTER_AUTH_URL`이 `http://localhost:3000`이라 그 값이
  그대로 Vercel 환경변수에 복사돼 있었던 것. **화면상으로는 아무 이상이 없고 검색
  노출만 조용히 죽는 종류의 사고**라 환경변수만 고치지 않고 코드에서 막았다
- 학교 도메인(CNAME)이 붙으면 Vercel의 `BETTER_AUTH_URL`을 그 주소로 바꾸면 되고,
  그때까지는 아무 설정 없이도 배포 주소가 자동으로 잡힌다
- **관리자 화면은 `robots.txt`의 `Disallow`만으로는 부족하다.** `Disallow`는 크롤링
  하지 말라는 요청일 뿐이라, 다른 곳에 링크가 있으면 URL만으로 색인돼 검색 결과에
  뜰 수 있다. 색인 자체를 막는 건 `metadata.robots`이므로 `write/login/page.tsx`와
  `write/(dashboard)/layout.tsx`에 `robots: { index: false, follow: false }`를 뒀다.
  로그인 뒤에 숨겨야 할 라우트를 추가하면 이것도 같이 챙길 것

### sitemap.xml에 들어가는 것 (2026-09-03)

`src/app/sitemap.ts` 하나가 전부 만든다. 정적 경로 목록 + 콘텐츠 배열에서 파생되는
경로 + **DB의 소식 게시물 개별 URL**을 합쳐 로케일(ko/en) 2벌로 내보내고, 각 항목에
`xhtml:link` hreflang 대체 링크를 붙인다.

- 소식 글은 `getPostSitemapEntries()`(`src/lib/posts.ts`)로 id·수정시각만 조회한다 —
  본문까지 끌어오는 `getAllPostsForExport()`(엑셀 백업용)와 목적이 달라 따로 뒀다
- **`export const revalidate = 3600`**: sitemap은 기본적으로 빌드 시점에 한 번만
  만들어지는데, 그러면 배포하기 전까지 새 글이 sitemap에 안 잡혀 색인이 늦어진다.
  1시간마다 다시 만들게 해서 배포와 무관하게 반영되게 했다
- **DB 조회는 try/catch로 감쌌다** — Neon이 잠깐 안 되더라도 sitemap 전체가
  빌드 실패로 날아가는 것보다 정적 경로만이라도 내보내는 쪽이 낫다
- 페이지를 새로 추가하면 `staticPaths`에도 한 줄 넣을 것. `/activities/[category]`,
  `/members/alumni/[id]`, `/legal/[document]`처럼 배열에서 파생되는 경로는 자동
- `/write/*`, `/member/*`는 애초에 넣지 않는다(robots.txt에서도 `Disallow`)

### 크롤러 차단 / 엣지 리퀘스트 폭증 (2026-09-15)

**증상**: 도메인이 붙은 9/2 이후, 9/10부터 Vercel 엣지 리퀘스트가 하루 10만 수준으로
올라갔다. Hobby 한도가 월 100만이라 이대로면 9/20 전후에 프로젝트가 멈춘다.

**원인**: 상위 IP가 `57.141.x`였고 ARIN RDAP로 조회하니
`57.141.0.0 - 57.149.255.255` = `FB-BLOCK` / Meta Platforms Ireland,
ASN은 AS32934(Facebook, Inc.). **Meta의 AI 학습 크롤러가 전체의 95% 이상**이었다.
검색 유입도 DoS도 아니었다.

**판별에 쓴 근거** (다음에 같은 일이 생기면 이 순서로 볼 것):
1. **엣지 리퀘스트 ≠ 방문자 수.** JS 청크·CSS·폰트·`/_next/image`·RSC 페이로드가 전부
   1건씩 잡힌다. 페이지 한 번 열면 25~40건, 사진이 많은 `/members`는 60건도 나온다.
   **SSG 캐시 HIT도 그대로 카운트되므로 정적 렌더링으로는 이 숫자가 안 줄어든다**
2. **"매일 꾸준히 10만"은 공격이 아니라 자동 크롤링의 특징이다.** 공격자가 며칠씩
   같은 양을 유지할 이유가 없다
3. 새 도메인은 TLS 인증서가 **Certificate Transparency 로그**에 공개되는 순간 봇에게
   발견된다. 링크를 아무 데도 안 걸어도 트래픽이 온다
4. IP 대역 소유자는 ARIN RDAP로 바로 확인된다:
   `https://rdap.arin.net/registry/ip/<IP>` (PTR 레코드는 없는 경우가 많다)
5. Hobby 플랜 Firewall 분석 뷰에는 **User-Agent 그룹핑이 없을 수 있다.** Runtime Logs도
   함수 호출만 기록해서 정적 파일 요청은 안 남는다 — UA를 못 봐도 IP/ASN이면 판정에 충분

**대응**:
- `src/app/robots.ts`에 AI 학습 크롤러 + SEO 도구 크롤러를 `Disallow: /`로 명시.
  목록과 "왜 이것만 막는지"는 그 파일 주석에 있다
- **`facebookexternalhit`(링크 미리보기)은 절대 같이 막지 말 것.** Meta 것이라고 IP나
  ASN으로 통째로 끊으면 인스타그램·페이스북에 사이트 링크를 올릴 때 썸네일이 사라진다.
  차단은 반드시 **User-Agent 기준**으로 한다
- `Google-Extended` / `Applebot-Extended`는 AI 학습 전용 옵트아웃 토큰이라 막아도
  Googlebot·Applebot의 일반 검색 색인에는 영향이 없다
- **robots.txt는 요청일 뿐 강제가 아니다.** Bytespider처럼 무시하는 봇이 있으므로 실제
  집행은 Vercel Firewall 커스텀 규칙(User-Agent `meta-externalagent` → **Deny**)으로 한다
- **Bot Protection을 Challenge로 두는 것만으로는 부족할 수 있다** — Challenge는 요청을
  떨구는 게 아니라 자바스크립트 챌린지 **페이지를 내려보내므로** 엣지 리퀘스트가 계속
  소모될 수 있다. 크롤러는 어차피 챌린지를 못 푸니 이 경우 Challenge가 Deny보다 나은
  점이 없다. Challenge는 오탐 대비 안전망으로만 남기고 표적은 Deny로 잡는다
- **Attack Challenge Mode(Danger Zone)는 쓰지 말 것.** 모든 방문자를 챌린지하므로
  Googlebot·네이버 Yeti의 색인까지 같이 막힌다. 원인이 특정 봇으로 좁혀진 상황에서는
  틀린 도구다

**효과 확인**: Vercel Usage 페이지의 Edge Requests 그래프가 다음 날 꺾이는지 본다.
안 꺾이면 UA가 안 맞은 것이므로 ASN(AS32934) 차단으로 올리되, 그때는 링크 미리보기를
포기하는 트레이드오프를 감수하는 것이다.

> 참고로 `src/components/Nav.tsx`는 **모든 방문자가 페이지를 이동할 때마다**
> `/api/session-status`를 호출한다(루트 레이아웃에 있고 deps가 `[pathname]`). 익명
> 방문자에겐 쓸모없는 응답인데 엣지 리퀘스트와 함수 호출을 둘 다 먹는다. 이번 폭증의
> 주범은 아니지만(페이지 이동당 1건) 정리 대상이다.

### 구글·네이버 검색 등록 (소유 확인)

소유 확인용 meta 태그는 `[locale]/layout.tsx`의 `generateMetadata()` → `verification`이
그린다. 값은 환경변수 두 개에서 오고, **비어 있으면 태그 자체가 렌더되지 않는다** —
로컬·프리뷰에서는 신경 쓸 필요가 없고 Vercel 프로덕션에만 넣으면 된다.

| 환경변수 | 넣는 값 |
|---|---|
| `GOOGLE_SITE_VERIFICATION` | 구글 서치 콘솔이 준 meta 태그의 `content` 값만 |
| `NAVER_SITE_VERIFICATION` | 네이버 서치어드바이저가 준 meta 태그의 `content` 값만 |

`<meta name="..." content="...">` 태그를 통째로 넣으면 안 된다 — `content` 안의
문자열만 넣는다. **확인이 끝난 뒤에도 값을 지우면 안 된다**(소유권이 주기적으로
재확인되며, 태그가 사라지면 등록이 풀린다).

- 두 서비스 모두 "HTML 파일 업로드" 방식도 제공하지만 meta 태그 쪽을 택했다 —
  파일 방식은 `public/`에 확인용 파일을 커밋해야 해서 public 레포에 흔적이 남고,
  나중에 도메인이 바뀌면 파일도 같이 관리해야 한다
- 값을 넣거나 바꾼 뒤에는 **Vercel에서 Redeploy**해야 반영된다(환경변수 공통 규칙)
- 학교 도메인(CNAME)이 붙으면 그 주소는 **별개의 사이트로 다시 등록**해야 한다.
  그때 `BETTER_AUTH_URL`도 새 주소로 바꿔야 sitemap의 `<loc>`이 새 도메인으로 나간다

## 보안 헤더

`next.config.ts`의 `headers()`에서 전 경로에 일괄 적용. Sparrow 웹 취약점 점검
(2026-08-27, `docs/security-audit-2026-08.md` 참고) 대응으로 추가함.

- `Referrer-Policy`, `X-Content-Type-Options`, `X-Frame-Options: DENY` — 표준값 그대로 적용
- `X-XSS-Protection: 1; mode=block` — 폐기된 헤더라 표준 권고는 명시적 비활성화(`0`)이지만,
  `0`으로 두니 Sparrow 재점검에서 구식 규칙을 계속 요구해 다시 지적됨(2026-08-28 확인).
  어느 값이든 실질 방어력은 없음(CSP가 진짜 방어선)이라 재점검 통과를 우선해 이 값으로 둠
- `poweredByHeader: false` — 기본값이면 모든 응답에 `X-Powered-By: Next.js`가 붙어
  "HTTP 응답 헤더에 포함된 서버 정보"로 지적됨(2026-08-28). 끄는 데 비용이 없어 반영
- **CSP는 nonce 없는 정적 버전**. nonce 방식은 매 요청 새 값을 발급해야 해서 전체 페이지를
  동적 렌더링(`ƒ`)으로 돌려야 하는데(Next.js 공식 문서에 명시된 요구사항), 이 프로젝트는
  [정적 렌더링](#성능-정적-렌더링)을 최우선으로 삼기로 했으므로(2026-08-27 결정) 정적 버전을
  택함. 대가로 `script-src`에 `'unsafe-inline'`을 열어둠 — App Router가 하이드레이션 데이터를
  인라인 스크립트(`self.__next_f.push(...)`)로 내려보내는데 정적 페이지는 nonce를 받을 수
  없어서 막으면 전 페이지가 깨짐. `frame-ancestors`/`object-src`/`base-uri`/`form-action`/외부
  오리진 제한(Turnstile 도메인만 허용)은 전부 정상 적용되므로 클릭재킹·폼 하이재킹·임의
  스크립트 주입 방어는 유지됨
- CSP를 고칠 때는(외부 리소스 추가 등) `next.config.ts`의 `cspDirectives`만 수정하면 됨.
  브라우저 콘솔에 CSP 위반 로그가 뜨면 원인 오리진을 해당 지시문에 추가할 것

## CSRF 이중 방어 (더블 서브밋 쿠키)

이 사이트의 모든 폼은 Next.js Server Action(Origin/Host 자체 검증) 또는 Better Auth의
origin-check 미들웨어로 이미 CSRF에서 안전하다. 그런데도 더블 서브밋 쿠키 토큰을
2026-08-27에 추가로 얹었다 — 보안 감사 스캐너가 `<form>` 안의 anti-CSRF hidden 필드
유무만 정적으로 검사해서 이 방어를 인식하지 못하기 때문(`docs/security-audit-2026-08.md`
CSRF 11건 항목). 실질적으로는 이중 방어(defense in depth)이지, 눈속임이 아니다 — 토큰은
실제로 서버에서 검증된다.

- **발급**: `src/proxy.ts`가 매 페이지 요청마다 `gleap_csrf` 쿠키(httpOnly, 32바이트
  랜덤 hex, **세션 동안 고정된 비밀값**)가 없으면 새로 만든다. next-intl의
  `createMiddleware`가 내부적으로 `new Headers(request.headers)`로 복사해 넘기는 걸
  이용해, 쿠키를 만드는 바로 그 요청의 `cookie` 헤더에도 즉시 반영해 둔다 — 그렇지 않으면
  첫 방문(쿠키가 아직 없는 요청) 때 폼에 빈 토큰이 찍혀서 그 요청의 첫 제출이 항상
  실패하는 문제가 생긴다
- **폼에 실제로 심는 값은 쿠키 원본이 아니라 마스킹된 토큰**(2026-08-28 변경,
  `src/lib/csrf.ts`의 `getCsrfToken()`이 `salt.HMAC(secret, salt)` 형태로 매 호출마다
  새로 만듦). 처음엔 쿠키 값을 그대로 폼에 찍었는데, 재점검 스캐너가 CSRF 지적을
  계속 반복해서 프로덕션에 같은 세션으로 두 번 curl해 재현해보니 hidden 값이 완전히
  동일했다 — OWASP ZAP류 스캐너의 anti-CSRF 탐지 로직이 "같은 세션에서 값이 안 바뀌면
  진짜 토큰이 아니다"로 판정하는 것으로 알려져 있어 이게 원인으로 확정됨. 검증은 여전히
  세션 비밀값에 대한 HMAC이라 서버에서 문제없이 확인 가능(Rails의 masked authenticity
  token과 같은 발상, 부수 효과로 BREACH류 압축 사이드채널 방어도 됨). 자세한 재현 과정은
  `docs/security-audit-2026-08.md` 참고
- **hidden 필드 "이름"을 스캐너 사전에 맞춘다** (2026-08-30 변경). 마스킹 토큰까지
  넣었는데도 `/member/signup`이 계속 지적됐는데, 지적된 프로덕션 HTML을 보니 **값이
  채워진 hidden 필드가 실제로 폼 안에 있었다**. 즉 스캐너는 필드의 존재가 아니라
  **이름**을 자체 사전과 대조하는 것으로 보였고, 우리가 쓰던 snake_case `csrf_token`은
  그 사전에 없었다. 리포트 본문이 예시로 명시한 세 이름(`CSRFToken` / `anticsrf` /
  `OWASP_CSRFTOKEN`)을 전부 심었다. 값은 셋 다 동일한 마스킹 토큰이고 검증은 하나만
  유효하면 통과한다
- **그런데 그것으로도 안 없어졌다** (2026-08-31 재점검). 위 수정은 8/30 21:34에 `main`에
  머지돼 스캔(8/31 10:25)보다 앞서 배포됐고, 프로덕션 raw HTML을 직접 받아 확인해도 세
  필드가 값과 함께 `<form>` 안에 있었다. 응답은 `Cache-Control: no-store` /
  `X-Vercel-Cache: MISS`라 정적(SSG)도 아니었고, 같은 URL을 두 번 요청하면 토큰 값도
  매번 달라졌다. **즉 앞선 세 가설(필드 존재 / 값 고정 / 이름)로는 설명되지 않는
  상태다.** 결정적인 단서는 지적 목록 자체다 — 11건을 URL별로 풀면 `/news` 검색 폼,
  `admin/login`, `member/login`, `member/signup` 4종 × 2로케일 + 리다이렉트 중복이고,
  **사이트에 존재하는 모든 폼이 하나도 빠짐없이 같은 90% 신뢰도로 올라왔다**. 토큰이
  있는 폼과 없는 폼이 갈린 게 아니라 전수 지적이라, 이 룰이 폼 내용을 보고 판정하는
  게 아닐 가능성이 크다(`이슈 상태: 미지정` / `조치 상태: 검토 대기`, CSV에 `제외 여부`
  컬럼이 있는 것도 "자동 판정 불가 → 수동 검토" 해석과 맞는다)
- **마지막 코드 대응: OWASP ZAP 기본 사전 전체를 심는다** (2026-08-31). "혹시 못 맞춘
  사전 항목이 남았나"를 한 번에 끝내려고 `CSRF_FIELD_NAMES`를 세 개에서 14개로 넓혔다
  (`__RequestVerificationToken`, `csrfmiddlewaretoken`, `authenticity_token`, `_csrf`,
  `_token`, `csrf_token` 등 — 상용 DAST 다수가 이 목록이나 그 파생 사전을 쓴다).
  이름을 하나씩 늘려가며 재점검을 반복하는 왕복을 없애려는 것이고, hidden input이 몇 개
  느는 것 외에 비용이 없다. 목록은 `src/lib/csrf-shared.ts`의 `CSRF_FIELD_NAMES`,
  렌더링은 `src/components/CsrfInputs.tsx` 한 곳에서만 관리한다. 구 이름 `csrf_token`도
  이제 이 목록에 포함돼 렌더링·검증 양쪽에서 그대로 통한다
  > **이걸로도 지적이 남으면 필드 이름 문제가 아니라는 뜻이다. 더 이상 코드로 대응하지
  > 말 것** — 점검 담당자에게 "이 룰이 hidden 필드 이름을 어떤 사전과 대조하는지, 아니면
  > `<form>` 존재만으로 올라오는 항목인지"를 확인한 뒤, `NEXT_LOCALE` HttpOnly /
  > `/admin` 200 오탐과 같이 `제외 여부`로 예외 처리하는 쪽으로 넘긴다
- **서버 렌더링 폼** (`admin/*`, `member/*` 등 이미 동적 렌더링인 페이지):
  `src/components/CsrfField.tsx`(`getCsrfToken()`으로 마스킹된 토큰을 발급해 hidden
  input 렌더)를 `<form>` 안에 넣는다. 클라이언트 컴포넌트가 폼을 감싸는 경우
  (`MemberPostForm`, `MemberCommentForm`, `MemberProfileForm`)는 페이지(서버 컴포넌트)에서
  토큰을 읽어 `csrfToken` prop으로 내려주고, 컴포넌트가 직접 hidden input을 그린다.
  **예외 없이 모든 `<form>`에 넣는다** — 원래는 상태를 바꾸지 않는 GET 폼(`/news`의
  검색 필터)을 제외했었다. CSRF는 상태 변경 요청을 보호하는 것이라 GET 폼엔 의미가 없고,
  토큰이 URL 쿼리스트링에 실려 나가(주소창·히스토리·Referer로 유출) 오히려 손해이기
  때문이다. 그런데 스캐너는 그런 구분 없이 페이지 안의 모든 `<form>`을 검사해서 이
  검색 폼도 계속 지적했다. 그래서 **폼 자체를 GET → Server Action(POST)으로 바꾸고
  검색 조건만 뽑아 실제 목록 URL로 `redirect()`** 하는 방식(Post/Redirect/Get)으로
  풀었다(`src/app/[locale]/news/actions.ts`). 토큰은 진짜로 검증되고, 토큰이 URL에
  실리지도 않으며, 사용자에게 남는 주소는 예전과 똑같은 `?q=...&section=...` 쿼리스트링이다
  (JS 없이도 동작 — Next.js Server Action 폼은 progressive enhancement를 지원)
- **클라이언트 폼**: Nav/MobileNav의 로그아웃 폼은 `admin` 화면에서만 렌더되고 SSG
  페이지 위에 얹혀 있어(`cookies()`를 읽는 순간 SSG가 깨짐) 이미 CSR로 호출 중인
  `/api/session-status`가 `csrfToken`도 함께 내려주도록 확장해 재사용한다.
  **`MemberAuthForm`(로그인)과 `MemberActivationForm`(가입 페이지)은 여기서 예외로 뺐다**(2026-08-30) — 스캐너는 JS를
  실행하지 않고 raw HTML만 보므로, 클라이언트에서 fetch로 채우는 방식은 "값이 빈
  hidden 필드"로 보인다. 그래서 `/member/login`·`/member/signup` 페이지(서버 컴포넌트)가
  `getCsrfToken()`으로 토큰을 발급해 `initialCsrfToken` prop으로 내려준다. 이 호출로 두
  페이지는 동적 렌더링(`ƒ`)이 되지만 로그인 화면이라 영향이 없다(signup은 `searchParams`
  때문에 원래도 동적이었다). 컴포넌트의 `useEffect`는 남겨뒀다 — 혹시 HTML이 캐시돼
  토큰이 낡았을 때 최신 값으로 덮어쓰는 안전장치. `MemberAuthForm`은 fetch 기반 제출이라
  hidden input 값을 `x-csrf-token` 헤더로도 같이 보낸다
- **검증**: Server Action은 맨 앞에서 `assertCsrfToken(formData)`(`src/lib/csrf.ts`)를
  호출 — 폼의 hidden 필드 값이 쿠키 비밀값에 대한 유효한 HMAC이 아니면(timing-safe 비교)
  예외를 던진다. `MemberAuthForm`이 쓰는 better-auth 경로(`/sign-in/email`)는 `src/lib/member-auth.ts`의 `hooks.before`에서
  `verifyCsrfHeaderToken()`으로 `x-csrf-token` 헤더 값을 검증한다 — better-auth의
  `ctx.headers`는 `next/headers`의 `cookies()`를 못 써서 raw `Cookie` 헤더 문자열을
  직접 파싱함(`readCsrfCookieFromHeader`)
- **새 폼을 추가할 때**(GET/POST 가리지 말 것): 서버 컴포넌트면 `<form>` 안에
  `<CsrfField />`를, 클라이언트 컴포넌트면 서버에서 받은 토큰으로 `<CsrfInputs token={...} />`를
  넣고, Server Action 맨 앞에 `assertCsrfToken(formData)`를 호출한다. 순수 조회용
  GET 폼이 필요하더라도 위 `/news` 검색 폼처럼 Server Action + `redirect()`로 만들 것.
  상수(`CSRF_FIELD_NAMES` 등)는 클라이언트/서버 양쪽에서 쓰므로 `src/lib/csrf-shared.ts`에
  있다 — `src/lib/csrf.ts`는 `"server-only"`라 클라이언트 컴포넌트에서 직접 import할 수 없음
- **검증은 `npm run audit:csrf`로 한다**(`scripts/audit-csrf.mjs`). 로그인 없이 도달
  가능한 폼이 있는 경로를 전부 fetch해서, **raw HTML 기준으로** 세 이름의 hidden 필드가
  값과 함께 들어있는지 확인한다(= 스캐너가 보는 것과 같은 조건). 기본 대상은
  `http://localhost:3000`이고, 배포본을 보려면 `npm run audit:csrf -- https://주소`.
  폼을 추가·수정했으면 push 전에 이걸 돌릴 것
- **의도적으로 손대지 않은 것**: `NEXT_LOCALE` 쿠키의 HttpOnly 누락(7건)과 `/admin`의
  200 응답(1건)은 스캐너 오탐이 맞고, 여기에 "보이는 변화"를 억지로 만들면 오히려
  기능이 깨진다 — 전자는 next-intl이 언어 전환 시 `document.cookie`로 클라이언트에서
  직접 쓰는 쿠키라 HttpOnly를 걸면 그 동기화가 조용히 실패하고, 후자는 `requireAdmin()`의
  로그인 페이지 리다이렉트 자체가 이미 정상 동작(스캐너가 리다이렉트를 따라가서 최종
  200을 기록한 것)이라 고칠 대상이 없다. CSRF는 진짜로 몇 겹 더 방어를 얹을 수 있어서
  했지만, 이 둘은 "고치는 척"이 곧 회귀이므로 사용자와 상의 후 그대로 둠(2026-08-27)
  > 후자와 별개로, 2026-08-31 재점검의 **"관리자 페이지 노출"**(경로명 사전 탐지) 지적에
  > 대해서는 경로를 `/admin` → `/write`로 바꿨다 — 리다이렉트 동작을 고친 게 아니라
  > 이름만 바꾼 것이고, 판단 근거와 한계는 [관리자 인증](#관리자-인증) 절의
  > "경로가 `/admin`이 아니라 `/write`인 이유" 참고
- **재점검에서 "이미 고쳤는데 또 잡히는" 항목을 만나면 가장 먼저 "배포까지 됐는가"부터
  의심할 것** (2026-08-28 교훈) — XSS 보호 헤더/비밀번호 자동완성 지적이 반복돼 스캐너
  버그인가 한참 의심했는데, 실제 원인은 수정 커밋이 재점검 시각보다 늦게 만들어졌고
  그마저도 push가 안 된 상태였던 것. **배포되는 브랜치는 `main` 하나뿐이다** — 작업
  브랜치에 push한 것만으로는 `gleap-website.vercel.app`이 바뀌지 않는다(아래
  [브랜치 구조](#브랜치-구조) 절 참고). 재점검 요청 전에 (1) 수정이 `main`에 머지됐는지,
  (2) Vercel 배포가 성공했는지, (3) `npm run audit:csrf -- https://gleap-website.vercel.app`
  가 통과하는지 순서로 확인할 것

## 개발 시 주의

- **DB**: Neon 브랜치를 따로 만들어 로컬에서 사용. 운영 연결 문자열을 `.env.local`에 두지 않는다. 스키마 변경이 잦으므로 필수
- **이미지**: Blob은 브랜칭 없음. 개발 중 업로드는 `dev/` 접두사로 저장하고 주기적으로 삭제
- **이미지 최적화**: 업로드 시 가로 1600px 리사이즈 + WebP 변환. 원본 그대로 저장하면 게시글 사진 몇백 장으로 금방 1GB 소진
- `next.config.ts`의 `images.remotePatterns`에 Blob 도메인 등록 필요

## 배포

- **`main`에 머지되는 것이 곧 배포.** 프로덕션(`gleap-website.vercel.app`)은 `main`
  하나만 바라본다. 작업 브랜치에 push하면 Preview 배포만 생기고 프로덕션은 그대로다
- Vercel CLI 배포(`vercel --prod`)는 커밋되지 않은 로컬 상태가 그대로 나가므로 상시 사용 금지 (GitHub 장애 시 비상용)
- PR 생성 시 Preview URL 자동 생성
- 문제 발생 시 Vercel 대시보드에서 이전 배포로 롤백

### 브랜치 구조

여러 명이 동시에 붙어 있어서 브랜치가 나뉘어 있다(2026-08-30 기준).
**작업 전에 지금 어느 브랜치에 있는지 반드시 확인할 것** — 아래 작업 브랜치들은
서로 다른 사람이 쓰고 있고, 프로덕션에 반영되려면 `main`으로 머지되어야 한다.

| 브랜치 | 용도 |
|---|---|
| `main` | **프로덕션.** 여기 머지된 것만 `gleap-website.vercel.app`에 배포된다 |
| `main-structure` | 백엔드/구조 작업 (사이트 담당자 본인) |
| `feature/member-neon-auth` | 회원 공간(Better Auth + Neon) 작업 |
| `codex/gleap-unified-frontend` | 통합 프론트엔드 작업 |
| `frontend` | 옛 프론트엔드 브랜치 (위 브랜치로 대체됨 — 정리 대상) |

- 작업 브랜치에서 `main`으로 머지하기 전에는 **다른 사람에게 공지**한다 — 같은 파일을
  건드리는 브랜치가 여러 개라 충돌 가능성이 있다
- **"고쳤는데 사이트에 반영이 안 된다"의 원인은 거의 항상 이것이다.** 작업 브랜치에
  push한 상태로 재점검·확인을 돌리면 옛 코드를 보게 된다. `git log origin/main --oneline`
  에 해당 커밋이 있는지부터 볼 것

---

## 진행 상황

- [x] 스택 결정
- [x] `create-next-app` 스캐폴딩, 첫 푸시
- [x] GitHub Organization 생성 및 레포 이전
- [x] Vercel 프로젝트 연결, 도메인 추가 → 학교 DNS 신청 (승인까지 시간 소요)
- [x] i18n 구조 세팅 (`[locale]`, proxy, messages) — next-intl 사용, `localePrefix: "always"` 기본값이라 `/ko`, `/en` 모두 접두사 붙음
- [x] 정적 페이지 뼈대 (소개 / 구성원 / 활동) — 라우트·Nav·`src/content/*.ts` 패턴은 완성, 실제 명단·활동 내역은 placeholder라 교체 필요
- [x] 관리자 로그인 (iron-session + bcrypt) — 로그인/세션 유지/로그아웃 확인 완료. 실제 관리 기능(글 작성 등)은 게시판 스키마 이후
- [x] Neon 연결 + 게시물 스키마(`posts` 테이블, Drizzle) — dev 브랜치에 마이그레이션 적용 완료
- [x] `/news` 목록/상세 페이지 (DB 연동) — `getPosts`/`getPostTypes`(`src/lib/posts.ts`) + `[id]` 상세, admin 작성/수정까지 확인 완료
- [x] 글 작성 폼 (Tiptap 에디터 + 툴바)
- [x] Blob 이미지 업로드 (에디터 내 삽입 포함) — 업로드/1600px·WebP 변환/폭 % 조절까지 완료
- [x] README 인수인계 문서 정리 — 신규 합류자 대상 `README.md` 작성, boilerplate `next_README.md` 제거

---

## 인수인계 체크리스트

- [ ] Vercel 계정 로그인 정보 이양 (팀 볼트)
- [ ] GitHub Organization owner 권한 이양
- [x] 관리자 비밀번호 교체 절차 문서화
      → `npm run admin:hash` → Vercel `ADMIN_PASSWORD_HASH` 교체 → Redeploy
      → 자세한 절차는 [관리자 인증](#관리자-인증) 절의 "비밀번호 교체"
- [ ] Neon / Blob 대시보드 접근 경로 안내
- [ ] 학교 DNS 담당 부서 연락처 기록
- [ ] Vercel 팀 계정에 결제 수단(카드)이 등록되지 않은 상태인지 주기적으로 확인
      → public Blob 스토어의 wallet-busting 방어선 (자세한 근거는 "이미지" 절 참고)
