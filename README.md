# Jin Portfolio

GitHub Pages용 정적 사이트입니다. 별도 빌드가 필요 없습니다.

## 게시

1. 압축을 풀고 index.html과 나머지 파일 및 폴더를 함께 main 브랜치 최상위에 올립니다. ZIP이나 상위 폴더를 통째로 올리면 안 됩니다.
2. Settings → Pages → Build and deployment에서 Deploy from a branch, main, /(root)를 선택해 저장합니다.
3. 배포 후 https://kkongaa05.github.io/Jin-portfolio/ 에서 첫 화면, #about, #work-1 부터 #work-4 까지 확인합니다.

## 작품 수정

- content.js의 profile과 각 ko 항목에 들어 있는 예시 이름, 이메일, 소개, 작품 설명을 교체합니다. index.html의 제목과 공유 설명도 함께 수정합니다.
- images에 사진을 추가한 뒤 content.js 맨 아래 images에서 해당 경로만 바꿉니다. 예를 들어 work-01-cover 값은 images/work-01-cover.webp로 바꿉니다. cover는 대표 사진, detail은 상세 사진입니다. 각 작품의 alt와 ko.alt에도 사진 설명을 적습니다.
- 빈칸은 -blank.svg로 끝나는 경로를 사용합니다. 실제 사진으로 바꾸면 확대 기능이 활성화됩니다.
- 경로 앞에 /를 붙이지 말고 파일명 대소문자를 맞춥니다.
- 현재 예시 문구가 남아 있어 검색 제외 설정을 유지합니다. 공개할 준비가 되면 index.html에서 robots 메타 태그를 삭제합니다. 검색 제외는 접근을 막지 않습니다.
- 편집기, 백업, 원본 작업 파일은 공개 저장소에 올리지 마세요.
