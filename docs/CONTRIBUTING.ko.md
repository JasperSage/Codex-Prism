# Codex Prism에 기여하기

[English](../CONTRIBUTING.md) · [简体中文](CONTRIBUTING.zh-CN.md) · [繁體中文](CONTRIBUTING.zh-TW.md) · [日本語](CONTRIBUTING.ja.md) · 한국어

Windows x64와 macOS Universal 미리 보기 모두 `main`에서 개발합니다. `main`에서 작업 브랜치를 만들고 PR 대상도 `main`으로 지정하세요. 커뮤니티에서 발견한 아이디어를 제안할 때는 출처와 함께 어떤 작업이 더 편해지는지 알려 주세요. [이슈](https://github.com/JasperSage/Codex-Prism/issues) · [디자인 조사(영어)](DESIGN-RESEARCH.md)

## 프로젝트 실행

- Windows에서는 `Start-Native-Prism.cmd`로 Prism을 실행하고 시작 로그를 확인할 수 있습니다.
- `Install-Codex-Prism.cmd`는 현재 Windows 사용자의 바탕 화면과 시작 메뉴에 바로 가기를 설치합니다.
- 두 플랫폼은 [native/](../native)의 조명, UI, 번역, 사용량 코드와 [선택형 작업 훅](../plugins/tideglass-activity)을 공유합니다. Windows 실행기는 `native/DesktopLauncher.cs`, macOS 실행기는 `native/macos/Launcher.swift`에 있습니다.
- 개발 검사에는 Node.js 18 이상을 사용합니다. 네이티브 검사에는 [지원되는 Codex 빌드](../native/compatibility.json)가 필요합니다.
- macOS에서는 Xcode와 Node.js를 설치한 뒤 저장소 루트에서 `node scripts/build-macos.cjs`를 실행해 Universal 앱을 빌드합니다. 현재 호환 목록에는 Apple Silicon용 미리 보기 빌드만 등록되어 있습니다. Intel 패키지 검사와 네이티브 Codex 실기기 검증은 별도로 진행합니다. [macOS 개발 안내(영어)](../CONTRIBUTING.md#macos)

## 변경 사항 검증

`node --test`는 두 플랫폼 모두에서 실행할 수 있습니다. 아래는 Windows용 검사입니다. macOS의 빌드, Chromium 검사 및 네이티브 검증 명령은 위 안내를 참고하세요.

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

PR에는 사용자가 체감하는 변경과 검증 결과를 적고, 네이티브 Codex와 Chromium 데모 중 어디에서 확인했는지 밝혀 주세요. 호환성 문제에는 OS, 아키텍처, Codex 빌드 번호를 포함하세요. 첨부할 화면과 로그에 개인정보가 있는지 확인하세요. [MIT 라이선스](../LICENSE)
