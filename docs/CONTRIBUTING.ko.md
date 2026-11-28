# Codex Prism에 기여하기

[English](../CONTRIBUTING.md) · [简体中文](CONTRIBUTING.zh-CN.md) · [繁體中文](CONTRIBUTING.zh-TW.md) · [日本語](CONTRIBUTING.ja.md) · 한국어

문제를 신고하거나 큰 변경을 논의할 때는 [이슈](https://github.com/JasperSage/Codex-Prism/issues)를 먼저 열 수 있습니다. PR을 제출하려면 저장소를 포크하고 변경 내용을 알 수 있는 이름으로 브랜치를 만드세요.

## 프로젝트 실행

- `Start-Native-Prism.cmd`는 Prism을 실행하고 시작 로그를 표시합니다.
- `Install-Codex-Prism.cmd`는 현재 Windows 사용자의 바탕 화면과 시작 메뉴에 바로 가기를 설치합니다.
- [native/](../native)에는 오버레이, 실행기, 사용량 읽기 코드가 있습니다. 선택형 작업 훅은 [plugins/tideglass-activity/](../plugins/tideglass-activity)에 있습니다.
- 개발 검사에는 Node.js 18 이상을 사용합니다. 네이티브 검사에는 [지원되는 Codex 빌드](../native/compatibility.json)가 필요합니다.
- Universal 패키지 빌드와 검증은 [macOS 개발 안내(영어)](../CONTRIBUTING.md#macos)를 참고하세요.

## 변경 사항 검증

저장소의 루트에서 변경과 관련된 검사를 실행합니다.

```powershell
node --test
.\native\Start-Native.ps1 -Smoke
node renderer-probe/preview.cjs "C:\Program Files\Google\Chrome\Application\chrome.exe"
```

네이티브 스모크 테스트는 임시 Codex 프로필에서 오버레이 로드, 언어 변경 신호, 새로고침, 제거를 확인합니다. 같은 스크립트에 `-SmokeLocale ko`를 전달하면 한국어 설정으로 Codex가 시작하는지 확인할 수 있습니다. Chromium 데모는 예시 데이터로 동작과 레이아웃을 검사합니다. 설치 프로그램을 변경했다면 최초 설치, 업데이트, 제거도 확인하세요.

## 번역 및 스크린샷

- 번역은 [native/locales/](../native/locales)에 있습니다. 키와 이름이 지정된 자리표시자를 `en.json`과 동일하게 유지하세요. Codex의 표시 언어를 바꾼 뒤 일반 크기와 좁은 창에서 모두 확인하세요.
- 언어를 추가하려면 `native/i18n.cjs`에 사전을 등록하고 `native/Install-Native.ps1`에 해당 파일을 포함하세요. 테스트 사례와 번역 문서 링크도 추가하세요.
- 미리 보기 명령의 마지막 인수에 `docs/images`를 추가하면 공개용 스크린샷을 다시 만들 수 있습니다. 데모 대화와 Prism UI는 영어로 표시합니다.

PR에는 사용자가 체감하는 변경과 실행한 검사를 적어 주세요. 호환성 문제에는 Windows와 Codex 버전도 포함해 주세요. 스크린샷과 로그를 첨부하기 전에 개인정보가 있는지 확인하세요. [MIT 라이선스](../LICENSE)
