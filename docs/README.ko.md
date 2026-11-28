# Codex Prism

[English](USER-GUIDE.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · 한국어

데스크톱 Codex에 프리즘 조명, 드래그할 수 있는 동반자 레이, 선택형 로컬 사용량 패널을 추가하는 애드온입니다.

[Windows용 다운로드](https://github.com/JasperSage/Codex-Prism/releases/latest/download/Codex-Prism-Windows-x64.zip) · [문제 신고](https://github.com/JasperSage/Codex-Prism/issues) · [개발 참여](CONTRIBUTING.ko.md)

![어두운 작업 공간의 레이 사용량 패널과 입력창 아래 토큰 요약](images/usage.png)

*영어 스크린샷에는 데모 대화와 예시 데이터가 사용됩니다.*

## Windows 설치 및 실행

Windows x64와 [지원되는 Microsoft Store 버전의 Codex](../native/compatibility.json)가 필요합니다. Prism은 Windows의 .NET Framework와 Codex에 포함된 Node 런타임을 사용합니다.

1. Windows ZIP을 내려받아 전체 파일의 압축을 풉니다. [소스 ZIP](https://github.com/JasperSage/Codex-Prism/archive/refs/heads/main.zip)에도 같은 설치 프로그램이 들어 있습니다.
2. 압축을 푼 폴더에서 **Install-Codex-Prism.cmd**를 두 번 클릭합니다.
3. 바탕 화면 또는 시작 메뉴의 **Codex Prism**을 엽니다. Codex가 실행 중이라면 작업을 저장하고 안내에 따라 Codex 메뉴에서 종료하세요. Prism이 네이티브 창을 다시 엽니다.

설치 전에 사용해 보려면 `Start-Native-Prism.cmd`를 실행하세요. 콘솔에서 시작 과정을 확인할 수 있습니다. Windows가 다운로드한 PowerShell 스크립트를 차단하는 경우 먼저 배포처를 확인하세요. 신뢰하는 ZIP의 **속성 → 차단 해제**를 선택한 뒤 압축을 다시 풉니다.

## macOS 미리 보기

macOS 미리 보기 버전은 소스에서 빌드할 수 있습니다. Finder 실행은 호환 목록에 있는 Apple Silicon용 Codex 빌드에서 지원됩니다. [macOS 사용 안내(영어)](USER-GUIDE.md#macos-preview) · [GitHub 미리 보기 패키지(영어)](USER-GUIDE.md#preview-builds-on-github) · [호환 목록](../native/compatibility.json)

## 표시 언어

Prism은 Codex 설정에서 선택한 표시 언어를 따릅니다. Codex가 언어를 적용하면 레이, 대화 목차, 작업 상태 메시지, 차트와 숫자 형식이 함께 바뀝니다. 한국어, 영어, 중국어 간체, 중국어 번체, 일본어를 지원합니다. 그 외 언어에서는 영어가 표시됩니다. Windows 설치 프로그램, 시작 메시지, 선택형 플러그인 목록에는 영어가 사용됩니다.

## 조명 효과와 레이아웃

레이를 클릭하면 패널이 열립니다. 레이를 드래그하거나 포커스를 둔 상태에서 방향키를 눌러 이동할 수 있습니다. **조명 효과** 탭에서 굴절 형태와 색상을 선택하고, 빛 강도와 테두리 밝기를 각각 조절하거나 시작 애니메이션을 미리 볼 수 있습니다. 시스템에서 동작 줄이기를 설정하면 해당 설정을 따릅니다. 공간이 충분하면 **워크벤치**가 대화 목차를 표시합니다. **스킨 일시 중지**를 선택하면 시각 효과가 잠시 사라집니다.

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

- **업데이트**　Prism으로 실행한 Codex를 종료한 후 새 버전의 `Install-Codex-Prism.cmd`를 실행합니다. 기존 바로 가기는 그대로 사용할 수 있습니다.
- **원래 화면으로 복귀**　Codex 메뉴에서 종료한 후 원래 아이콘으로 엽니다.
- **제거**　Prism을 닫고 시작 메뉴의 **Uninstall Codex Prism**을 실행합니다. 선택형 훅은 Codex의 플러그인 화면에서 관리합니다.
- **시작 실패**　`%LOCALAPPDATA%\Tideglass\native-launch.log`를 확인하세요. Codex를 최근에 업데이트했다면 [지원 버전](../native/compatibility.json)도 확인하세요.
- **빈 차트**　로컬 대화에서 사용량이 켜져 있는지 확인합니다. 소요 시간이 기록된 턴이 끝나면 차트에 표시됩니다.

## 소스와 기여

Prism은 서명된 Codex 앱을 시작할 때 상속되는 로컬 디버깅 파이프를 통해 자체 UI를 불러옵니다. 설치 범위는 현재 Windows 사용자입니다. 자세한 내용은 [기여 가이드](CONTRIBUTING.ko.md)를 참고하세요.

조명 효과, 동반자, 사용량 패널은 Antigravity용 [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism)에서 영감을 받았습니다. 사용량 용어는 [Codex App Server 문서](https://learn.chatgpt.com/docs/app-server)를 참고했습니다.

[MIT 라이선스](../LICENSE)
