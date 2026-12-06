/* =====================================================================
   전시 안내 페이지 설정 파일
   - 선생님이 고칠 곳은 이 파일과 data/programs.json 두 곳뿐입니다.
   - 따옴표("")와 쉼표(,)는 지우지 말고, 따옴표 안의 글자만 바꿔 주세요.
   ===================================================================== */
window.EXHIBIT_CONFIG = {
  /* 1) 화면 맨 위에 나오는 글 */
  SCHOOL: "강서중학교",
  FESTIVAL: "2026 신연제",
  FESTIVAL_DATE: "2026. 12. 30.(수)",
  TITLE: "해 보고, 만들고, 꿈꾸다",
  SUBTITLE: "강서중 학년말 진로 체험 이야기",   /* 큰 제목 바로 아래 한 줄. 비우면("") 숨김 */
  INTRO: "2026학년도 학년말, 강서중 학생들이 참여한 진로·자기성장 프로그램의 활동과 결과물을 소개합니다. 카드를 누르면 활동 사진과 학생 만족도(별점)를 볼 수 있어요.",

  /* 2) 프로그램 내용을 어디서 읽을지 고릅니다.
        "json"  → 저장소의 data/programs.json 파일 (지금 쓰는 방식)
        "sheet" → 구글 시트 (아래 SHEET_CSV_URL에 '웹에 게시' CSV 주소를 넣어야 함) */
  DATA_SOURCE: "json",
  JSON_URL: "data/programs.json",
  SHEET_CSV_URL: "",

  /* 2-1) 학생 만족도(별점 평균) CSV 주소: 설문 응답 시트의 '별점평균' 탭을 '웹에 게시'한 주소.
          비워 두면("") 별점 표시를 끕니다. */
  RATINGS_CSV: "https://docs.google.com/spreadsheets/d/e/2PACX-1vSS8nlJryYLdCmADAoXN6EvElrdqw4B0x06Vyd56XWu6Hu7sP5F0zqbh3olLiURu8yT8zf1FJEsGYe0/pub?gid=69613561&single=true&output=csv",

  /* 2-2) "만족도 남기기" 버튼이 여는 설문 주소. 비워 두면("") 그 버튼을 숨깁니다.
          학생용은 학교 구글 계정 로그인 필요. */
  SURVEY_STUDENT_URL: "https://docs.google.com/forms/d/e/1FAIpQLSeA5qCQa1xV3bfyQRKjOCwru0DU6IkKKxPwIxPPFyWczJIB5Q/viewform",
  SURVEY_PARENT_URL: "https://docs.google.com/forms/d/e/1FAIpQLSeNJeoTHhB3uWUFX-cDlVdo5uPs2H5KjRPCYzVRd0_ZsqcvbA/viewform",

  /* 3) 날짜를 '12/2'처럼 연도 없이 적었을 때 붙일 연도 */
  YEAR: 2026,

  /* 4) 공개 주소 (QR 코드에 들어가는 주소). 주소가 바뀌면 여기만 고치면 됩니다. */
  SITE_URL: "https://mswp96-del.github.io/gangseo-festival-exhibit/"
};
