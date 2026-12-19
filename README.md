# bareun

GitHub Pages로 배포하는 정적 사이트입니다.

- 주소: https://gisunglee.github.io/bareun/
- 빌드 도구 없음: `index.html`, `assets/` 를 그대로 배포합니다.
- `.nojekyll`: GitHub Pages의 Jekyll 처리를 끕니다(`_` 로 시작하는 폴더도 그대로 배포).

## 로컬에서 보기

```powershell
python -m http.server 8000
```

브라우저에서 http://localhost:8000 을 엽니다.

## 배포

`main` 브랜치에 push 하면 1~2분 뒤 자동 반영됩니다.
(저장소 Settings → Pages → Source: Deploy from a branch, Branch: `main` / `(root)`)

## 구조

```
index.html          첫 화면
404.html            없는 주소 안내
assets/css/style.css
.nojekyll
```
