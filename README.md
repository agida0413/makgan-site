# makganonline.com 정적 안내 사이트

막간 운영 종료(2026-11-28) 안내 · 앱 3개(N년차 연습생 · 도마 박자 · 네가 머문 자리)의 개인정보 처리방침 · 지원 페이지 · 도마 박자 시나리오 묶음(beat-packs).
GitHub Pages 로 내보낸다. 원본은 AI_Judge 저장소 n_shutdown 의 deploy/notice/site — 바꾸면 여기에도 복사.
앱스토어에 등록된 주소(/privacy · /legal/<앱>/)는 바꾸지 말 것.

도마 박자 1.0.0은 목록과 팩 정의를 바이트로 읽고, 팩 정의의 SHA-256을 검사한다. iOS 통신 모듈은 `application/json` 응답을 객체로 변환하므로, Pages에는 원본 JSON 바이트를 `beat-packs/manifest.json/index.html` 및 `beat-packs/<id>/pack.json/index.html`에 저장한다. 앱은 기존 `.json` 주소로 요청하고 Pages의 디렉터리 리디렉션을 따라간다.

다음 팩은 별도 임시 폴더에서 만든다. 임시 폴더의 시작 목록으로 현재 `manifest.json/index.html`을 복사하고, 완성된 목록과 팩 정의를 위 경로에 바이트 그대로 복사한다. 음악과 그림은 각 팩의 `music/`, `img/`에 둔다. 배포 후 앱이 쓰는 주소로 접속해 최종 응답 유형과 실제 파일 해시를 확인한다.
