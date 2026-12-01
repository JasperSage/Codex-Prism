# Codex Prism

[English](USER-GUIDE.md) · [简体中文](README.zh-CN.md) · [繁體中文](README.zh-TW.md) · [日本語](README.ja.md) · 한국어

Codex Prism은 Windows x64와 macOS용 네이티브 Codex를 위한 커뮤니티 애드온입니다. 조명을 조절하고, 동반자 레이를 작업 옆에 두고, 현재 대화에서 사용한 토큰을 로컬로 확인할 수 있습니다.

[Windows x64 안정판 ZIP](https://github.com/JasperSage/Codex-Prism/releases/download/v0.4.0/Codex-Prism-Windows-x64.zip) · [macOS 미리 보기 DMG](https://github.com/JasperSage/Codex-Prism/releases/download/v0.4.0-beta.1/Codex-Prism-macOS-universal-preview.dmg)

[Windows v0.4.0 릴리스](https://github.com/JasperSage/Codex-Prism/releases/tag/v0.4.0) · [macOS v0.4.0-beta.1 릴리스](https://github.com/JasperSage/Codex-Prism/releases/tag/v0.4.0-beta.1) · [문제 신고](https://github.com/JasperSage/Codex-Prism/issues) · [개발 참여](CONTRIBUTING.ko.md)

![어두운 작업 공간의 레이 사용량 패널과 입력창 아래 토큰 요약](images/usage.png)

*영어 스크린샷에는 데모 대화와 예시 데이터가 사용됩니다.*

## Windows 설치 및 실행

Windows x64와 [지원되는 Microsoft Store 버전의 Codex](../native/compatibility.json)가 필요합니다. Prism은 Windows의 .NET Framework와 Codex에 포함된 Node 런타임을 사용합니다.

1. 위의 Windows ZIP을 내려받아 전체 파일의 압축을 풉니다.
2. Codex Prism이 열려 있으면 Codex 메뉴에서 종료한 뒤 압축을 푼 폴더의 **Install-Codex-Prism.cmd**를 두 번 클릭합니다.
3. 바탕 화면 또는 시작 메뉴의 **Codex Prism**을 엽니다. Codex가 실행 중이라면 작업을 저장하고 안내에 따라 Codex 메뉴에서 종료하세요. Prism이 네이티브 창을 다시 엽니다.

**Codex Prism** 바로가기로 Prism을 함께 실행할 수 있으며 작업 표시줄에 고정할 수도 있습니다. 시작 메뉴의 **ChatGPT**는 Microsoft Store 버전을 엽니다. `main` 빌드로 업데이트하면 이전 버전에서 연결한 바로가기가 복원됩니다. Prism을 불러오기 전에 Codex가 비정상 종료되면 등록된 앱을 한 번 엽니다.

**ChatGPT** 아이콘으로 Prism을 열려면 `main` 빌드의 압축을 푼 폴더에서 `Install-Codex-Prism.cmd chatgpt`를 한 번 실행합니다. 바탕 화면에 **ChatGPT** 바로가기가 추가되며, 공식 Codex를 직접 여는 개인 시작 메뉴 바로가기도 연결됩니다. 평소에는 Microsoft Store의 같은 이름 항목과 구별되는 바탕 화면 아이콘을 사용하세요. 업데이트 후에도 설정이 유지되며, Prism을 제거하면 바로가기로 원래 Codex가 열립니다.

설치 전에 사용해 보려면 `Start-Native-Prism.cmd`를 실행하세요. 콘솔에서 시작 과정을 확인할 수 있습니다. Windows가 다운로드한 PowerShell 스크립트를 차단하는 경우 먼저 배포처를 확인하세요. 신뢰하는 ZIP의 **속성 → 차단 해제**를 선택한 뒤 압축을 다시 풉니다.

## macOS 미리 보기

macOS 14 이상이 필요합니다. 이 미리 보기는 Apple Silicon에서 공식 Codex **26.1120.50957 (30866)**을 실행할 수 있습니다. Universal DMG에는 패키징 검증용 Intel 실행기와 런타임도 들어 있습니다. [호환 목록](../native/compatibility.json)

위의 DMG를 내려받아 열고 **Codex Prism**을 응용 프로그램 폴더로 드래그하세요. 미리 보기에는 임시 서명(ad-hoc signing)을 사용합니다. macOS가 앱을 차단하면 같은 버전의 소스로 직접 빌드할 수 있습니다. [다운로드 및 검증(영어)](USER-GUIDE.md#downloads-and-checksums) · [빌드 안내(영어)](USER-GUIDE.md#macos-preview)

**Codex Prism**을 Dock에 유지하고 평소에는 여기에서 Codex를 여세요.

## 표시 언어

Prism은 Codex 설정에서 선택한 표시 언어를 따릅니다. Codex가 언어를 적용하면 레이, 대화 목차, 작업 상태 메시지, 차트와 숫자 형식이 함께 바뀝니다. 한국어, 영어, 중국어 간체, 중국어 번체, 일본어를 지원합니다. 그 외 언어에서는 영어가 표시됩니다. 설치 프로그램, 실행기 메시지, 선택형 플러그인 목록에는 영어가 사용됩니다.

## 조명 효과와 레이아웃

레이를 클릭하면 패널이 열립니다. 레이를 드래그하거나 포커스를 둔 상태에서 방향키를 눌러 이동할 수 있습니다. **조명 효과** 탭에서 굴절 형태와 색상을 선택하고, 빛 강도와 테두리 밝기를 각각 조절하거나 시작 애니메이션을 미리 볼 수 있습니다. 시스템에서 동작 줄이기를 설정하면 해당 설정을 따릅니다. 공간이 충분하면 **워크벤치**가 대화 목차를 표시합니다. `main` 빌드에서 **조명 효과 → Prism 일시 중지**를 선택하면 시각 효과, 사용량 및 작업 상태 새로 고침이 중지됩니다. 다시 시작해도 선택이 유지되며, 레이를 열어 다시 켤 수 있습니다.

**레이 → 조명 효과 → 작업 장면**을 열면 조명과 레이아웃을 함께 전환할 수 있습니다.

- **집중**은 낮은 밝기의 정적인 빛과 기본 레이아웃을 적용합니다.
- **검토**는 물빛 프리즘을 적용하고 넓은 창에 대화 목차를 표시합니다.
- **쇼케이스**는 기본 레이아웃에 밝은 호박색 오로라를 더합니다.

**실행 취소**를 누르면 마지막 전환 전의 조명과 레이아웃이 복원됩니다. 장면의 설정을 조정해 어느 장면과도 일치하지 않으면 **사용자 지정**으로 표시됩니다. 장면 설정을 수동으로 바꾸거나 창을 새로고침하면 전환을 취소할 수 없습니다.

![시작할 때 표시되는 프리즘 굴절 애니메이션](images/startup.png)

![밝은 작업 공간의 조명 효과 탭](images/effects.png)

## 장면 연동과 공유

**레이 → 조명 효과 → 장면 연동**을 열고 작업 중, 승인 대기, 완료 직후에 쓸 조명을 고릅니다. 각 행의 버튼으로 조명을 먼저 시험할 수 있습니다. 대화 탭에서 작업 상태를 연결하면 열어 둔 로컬 대화의 상태에 맞춰 조명이 바뀝니다. 단계가 끝나거나 대화를 바꾸면 저장한 조명으로 돌아옵니다. 레이아웃과 시스템의 동작 줄이기 설정은 유지됩니다.

**데이터**와 **턴 비교**는 Windows v0.4.0 안정판과 macOS v0.4.0-beta.1 미리 보기에서 사용할 수 있습니다. [다운로드 및 검증(영어)](USER-GUIDE.md#downloads-and-checksums)

**레이 → 데이터**를 엽니다. **장면 내보내기**로 조명과 레이아웃 설정 여섯 개를 JSON에 저장할 수 있습니다. **장면 가져오기**로 파일을 선택하거나 패널에 놓고, 미리 보기에서 확인한 뒤 **장면 적용**을 누르세요. 텍스트로 공유하려면 **레시피 붙여넣기**를 사용합니다. 실행 취소로 이전 설정을 복원할 수 있습니다.

활동 플러그인을 이미 사용한다면 Codex 플러그인 페이지에서 v0.5.0으로 업데이트하세요. 작업 상태를 연결하면 **최근 완료된 작업**에 현재 로컬 대화의 최근 완료 기록이 표시됩니다. 해당 질문이 있으면 **질문으로 이동**을 선택할 수 있습니다. 로컬 사용량이 켜져 있고 해당 턴의 데이터가 있으면 출력 토큰과 소요 시간도 표시됩니다.

## 로컬 사용량과 작업 상태

**로컬 대화 사용량**을 켜고 **사용량 → 턴 비교**에서 기준과 비교 대상을 고릅니다. 출력 토큰, 소요 시간, 평균 속도의 차이를 확인하고, 해당 질문을 찾은 경우 **질문으로 이동**을 누를 수 있습니다. **데이터 → 사용량 CSV 내보내기**로 열어 둔 대화의 집계와 소요 시간을 저장하세요.

로컬 대화를 열면 입력창 아래에 사용량 요약이 표시됩니다. **턴별 출력량** 차트의 막대를 선택하면 데이터가 있는 최근 최대 12개 턴을 확인할 수 있습니다.

| 항목 | 의미 |
| --- | --- |
| 대화 누계 | Codex가 기록한 전체 토큰 수입니다. 캐시된 입력은 입력에 포함됩니다. |
| 컨텍스트 사용률 | 최근 모델 호출의 토큰 수를 컨텍스트 한도로 나눈 값입니다. |
| 직전 턴 평균 | 출력 토큰 수를 도구 실행 및 대기 시간을 포함한 전체 턴 소요 시간으로 나눈 값입니다. |

`main` 빌드에서는 저장된 설정이 없을 때 사용량 집계가 켜집니다. **레이 → 사용량 → 로컬 대화 사용량**에서 바꿀 수 있으며 다른 창이나 재시작 후에도 선택이 유지됩니다. 공개된 Windows v0.4.0과 macOS v0.4.0-beta.1은 처음 실행할 때 집계가 꺼져 있습니다.

현재 로컬 대화의 토큰 수와 소요 시간을 읽고 메모리에서 표시 값을 계산합니다. 데이터가 없으면 **—** 또는 대기 안내가 표시됩니다.

**대화** 탭에서 질문으로 이동하거나 Codex에서 검토할 초안을 열 수 있습니다. **작업 상태 연결**은 선택형 로컬 훅을 엽니다. 이를 연결하면 레이가 작업 진행, 완료, 중단, 승인 대기에 반응합니다.

## 업데이트, 제거 및 문제 해결

- **Windows x64**에서 업데이트하려면 Codex를 종료한 후 새 `Install-Codex-Prism.cmd`를 실행합니다. 원래 화면으로 돌아가려면 레이에서 Prism을 일시 중지하세요. 시작 메뉴에서 **Uninstall Codex Prism**을 실행하여 제거할 수 있습니다.
- **macOS**에서는 Prism을 종료한 뒤 응용 프로그램 폴더의 앱을 교체하면 업데이트됩니다. Dock 메뉴의 **Quit Codex Prism**을 선택하면 원래 화면으로 돌아갑니다. 제거하려면 종료한 **Codex Prism.app**을 휴지통으로 옮기세요.
- 선택형 작업 훅은 두 플랫폼 모두 Codex 플러그인 화면에서 관리합니다.
- **시작 실패**　Windows는 `%LOCALAPPDATA%\Tideglass\native-launch.log`, macOS는 `~/Library/Logs/Codex Prism/native-launch.log`를 확인하세요. Codex를 최근에 업데이트했다면 [지원 버전](../native/compatibility.json)도 확인하세요.
- **빈 차트**　로컬 대화에서 사용량이 켜져 있는지 확인합니다. 소요 시간이 기록된 턴이 끝나면 차트에 표시됩니다.

## 소스와 기여

두 플랫폼 모두 `main`에서 개발합니다. 레이, 조명, 사용량, 번역 코드는 공유하고 실행기와 설치 프로그램은 OS에 맞춰 관리합니다. [기여 가이드](CONTRIBUTING.ko.md) · [디자인 조사(영어)](DESIGN-RESEARCH.md)

조명 효과, 동반자, 사용량 패널은 Antigravity용 [Obsidian Prism](https://github.com/RMvdesi/obsidian-prism)에서 영감을 받았습니다. 사용량 용어는 [Codex App Server 문서](https://learn.chatgpt.com/docs/app-server)를 참고했습니다.

[MIT 라이선스](../LICENSE)
