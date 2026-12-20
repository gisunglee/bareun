# bareun

바른아이오 회사 소개 사이트. GitHub Pages로 배포하는 정적 사이트입니다(빌드 도구 없음).

- 주소: https://gisunglee.github.io/bareun/

## 로컬에서 보기

```powershell
python -m http.server 8000
```

브라우저에서 http://localhost:8000 을 엽니다.

## 구조

```
index.html              한 페이지 전체(문구는 모두 여기)
404.html                없는 주소 안내
assets/css/style.css    스타일
assets/js/main.js       헤더·메뉴, 스크롤 연출, 인포그래픽, 메일 주소 조합·복사
assets/js/rag-demo.js   RAG 체험 데모(관광지 자료 + BM25 검색 + 틀 기반 추천)
assets/img/             파비콘, 로고 모양(mark.svg, 문의 섹션 무늬), 공유 미리보기 이미지(og.png)
.nojekyll               GitHub Pages의 Jekyll 처리 끄기
```

## 자주 바꿀 곳

- 문의 메일: `index.html` 의 `data-user` / `data-domain` (두 곳: 문의 섹션, 푸터)
- 참여 이력: `index.html` 의 `clients-list`
- RAG 데모 자료: `assets/js/rag-demo.js` 의 `DOCS`
- 별도 도메인을 연결하면 `index.html` 의 `og:url`, `og:image` 주소를 새 도메인으로 바꿉니다.

## 배포

`main` 브랜치에 push 하면 1~2분 뒤 반영됩니다.
(저장소 Settings → Pages → Source: Deploy from a branch, Branch: `main` / `(root)`)
