# Codex Prism

[English](USER-GUIDE.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · 한국어

Codex Prism은 Windows x64와 macOS용 네이티브 Codex를 위한 커뮤니티 애드온입니다. 조명을 조절하고, 동반자 레이를 작업 옆에 두고, 현재 대화에서 사용한 토큰을 로컬로 확인할 수 있습니다. Windows는 안정판, macOS는 Universal 미리 보기 버전을 제공합니다.

[Windows 안정판 다운로드](https://github.com/JasperSage/Codex-Prism/releases/latest/download/Codex-Prism-Windows-x64.zip) · [macOS 미리 보기](#macos-미리-보기) · [문제 신고](https://github.com/JasperSage/Codex-Prism/issues) · [개발 참여](CONTRIBUTING.ko.md)

![어두운 작업 공간의 레이 사용량 패널과 입력창 아래 토큰 요약](images/usage.png)

*영어 스크린샷에는 데모 대화와 예시 데이터가 사용됩니다.*

## Windows 설치 및 실행

Windows x64와 [지원되는 Microsoft Store 버전의 Codex](../native/compatibility.json)가 필요합니다. Prism은 Windows의 .NET Framework와 Codex에 포함된 Node 런타임을 사용합니다.

1. 위의 Windows 안정판 ZIP을 내려받아 전체 파일의 압축을 풉니다. 최신 변경 사항을 테스트하려면 `main`의 미리 보기 패키지를 받으세요. [미리 보기 다운로드 안내(영어)](USER-GUIDE.md#preview-builds-on-github)
2. 압축을 푼 폴더에서 **Install-Codex-Prism.cmd**를 두 번 클릭합니다.
3. 바탕 화면 또는 시작 메뉴의 **Codex Prism**을 엽니다. Codex가 실행 중이라면 작업을 저장하고 안내에 따라 Codex 메뉴에서 종료하세요. Prism이 네이티브 창을 다시 엽니다.

설치 전에 사용해 보려면 `Start-Native-Prism.cmd`를 실행하세요. 콘솔에서 시작 과정을 확인할 수 있습니다. Windows가 다운로드한 PowerShell 스크립트를 차단하는 경우 먼저 배포처를 확인하세요. 신뢰하는 ZIP의 **속성 → 차단 해제**를 선택한 뒤 압축을 다시 풉니다.

## macOS 미리 보기

macOS 14 이상이 필요합니다. 현재 Apple Silicon용 공식 Codex **26.1120.50957 (30866)**이 미리 보기 대상으로 등록되어 있으며 실기기 검증은 아직 진행 전입니다. Universal 패키지에 Intel용 실행기가 포함되어 있지만 호환 목록에 등록된 Intel용 Codex 빌드는 아직 없습니다. [호환 목록](../native/compatibility.json)

GitHub에 로그인한 뒤 `main`의 성공한 검증 실행에서 **macos-universal-preview**를 받습니다. 압축을 풀고 `shasum -a 256 -c SHA256SUMS.txt`로 검사한 다음 DMG를 열어 **Codex Prism**을 응용 프로그램 폴더로 드래그하세요. 미리 보기 패키지에는 임시 서명(ad-hoc signing)을 사용합니다. macOS가 다운로드한 앱을 차단하면 `main` 소스로 직접 빌드할 수 있습니다. [패키지 다운로드 안내(영어)](USER-GUIDE.md#preview-builds-on-github) · [빌드 안내(영어)](USER-GUIDE.md#macos-preview)

## 표시 언어

Prism은 Codex 설정에서 선택한 표시 언어를 따릅니다. Codex가 언어를 적용하면 레이, 대화 목차, 작업 상태 메시지, 차트와 숫자 형식이 함께 바뀝니다. 한국어, 영어, 중국어 간체, 중국어 번체, 일본어를 지원합니다. 그 외 언어에서는 영어가 표시됩니다. 설치 프로그램, 실행기 메시지, 선택형 플러그인 목록에는 영어가 사용됩니다.

## 조명 효과와 레이아웃

레이를 클릭하면 패널이 열립니다. 레이를 드래그하거나 포커스를 둔 상태에서 방향키를 눌러 이동할 수 있습니다. **조명 효과** 탭에서 굴절 형태와 색상을 선택하고, 빛 강도와 테두리 밝기를 각각 조절하거나 시작 애니메이션을 미리 볼 수 있습니다. 시스템에서 동작 줄이기를 설정하면 해당 설정을 따릅니다. 공간이 충분하면 **워크벤치**가 대화 목차를 표시합니다. **스킨 일시 중지**를 선택하면 시각 효과가 잠시 사라집니다.

`main` 미리 보기에서 **레이 → 조명 효과 → 작업 장면**을 열면 조명과 레이아웃을 함께 전환할 수 있습니다.

- **집중**은 낮은 밝기의 정적인 빛과 기본 레이아웃을 적용합니다.
- **검토**는 물빛 프리즘을 적용하고 넓은 창에 대화 목차를 표시합니다.
- **쇼케이스**는 기본 레이아웃에 밝은 호박색 오로라를 더합니다.

**실행 취소**를 누르면 마지막 전환 전의 조명과 레이아웃이 복원됩니다. 장면의 설정을 조정해 어느 장면과도 일치하지 않으면 **사용자 지정**으로 표시됩니다. 장면 설정을 수동으로 바꾸거나 창을 새로고침하면 전환을 취소할 수 없습니다. Windows 안정판 v0.3.0에서는 각 항목을 개별 설정합니다.

![시작할 때 표시되는 프리즘 굴절 애니메이션](images/startup.png)

![밝은 작업 공간의 조명 효과 탭](images/effects.png)

## 로컬 사용량과 작업 상태

로컬 대화를 열고 **레이 → 사용량 → 로컬 대화 사용량**을 켭니다. 입력창 아래에도 요약 수치가 나타납니다. **턴별 출력량** 차트의 막대를 선택하면 데이터가 있는 최근 최대 12개 턴을 확인할 수 있습니다.

| 항목 | 의미 |
| --- | --- |
| 대화 누계 | Codex가 기록한 전체 토큰 수입니다. 캐시된 입력은 입력에 포함됩니다. |
| 컨텍스트 사용률 | 최근 모델 호출의 토큰 수를 컨텍스트 한도로 나눈 값입니다. |
| 직전 턴 평균 | 출력 토큰 수를 도구 실행 및 대기 시간을 포함한 전체 턴 소요 시간으로 나눈 값입니다. |

사용량 수집은 기본적으로 꺼져 있습니다. 켜면 현재 로컬 대화의 토큰 수와 소요 시간을 읽고 메모리에서 표시 값을 계산합니다. 데이터가 없으면 **—** 또는 대기 안내가 표시됩니다.

**대화** 탭에서 질문으로 이동하거나 Codex에서 검토할 초안을 열 수 있습니다. **작업 상태 연결**은 선택형 로컬 훅을 엽니다. 이를 연결하면 레이가 작업 진행, 완료, 중단, 승인 대기에 반응합니다.

## 업데이트, 제거 및 문제 해결

- **Windows x64**에서 업데이트하려면 Codex를 종료한 후 새 `Install-Codex-Prism.cmd`를 실행합니다. 원래 화면으로 돌아가려면 원래 Codex 아이콘으로 다시 열고, 제거하려면 시작 메뉴에서 **Uninstall Codex Prism**을 실행합니다.
- **macOS**에서는 Prism을 종료한 뒤 응용 프로그램 폴더의 앱을 교체하면 업데이트됩니다. Dock 메뉴의 **Quit Codex Prism**을 선택하면 원래 화면으로 돌아갑니다. 제거하려면 종료한 **Codex Prism.app**을 휴지통으로 옮기세요.
- 선택형 작업 훅은 두 플랫폼 모두 Codex 플러그인 화면에서 관리합니다.
- **시작 실패**　Windows는 `%LOCALAPPDATA%\Tideglass\native-launch.log`, macOS는 `~/Library/Logs/Codex Prism/native-launch.log`를 확인하세요. Codex를 최근에 업데이트했다면 [지원 버전](../native/compatibility.json)도 확인하세요.
- **빈 차트**　로컬 대화에서 사용량이 켜져 있는지 확인합니다. 소요 시간이 기록된 턴이 끝나면 차트에 표시됩니다.

## 소스와 기여

두 플랫폼 모두 `main`에서 개발합니다. 레이, 조명, 사용량, 번역 코드는 공유하고 실행기와 설치 프로그램은 OS에 맞춰 관리합니다. [기여 가이드](CONTRIBUTING.ko.md) · [디자인 조사(영어)](DESIGN-RESEARCH.md)

조명 효과, 동반자, 사용량 패널은 Antigravity용 [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism)에서 영감을 받았습니다. 사용량 용어는 [Codex App Server 문서](https://learn.chatgpt.com/docs/app-server)를 참고했습니다.

[MIT 라이선스](../LICENSE)
