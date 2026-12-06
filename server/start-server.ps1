# Baby Craft 서버 켜기 (Windows)
# 채널마다 화면 없는 크롬으로 index.html?server={채널} 을 띄워, 그 채널의 세상(동물, 아이템, 보스, 바뀐 칸)을 돌린다.
# 사람 기기(GitHub Pages)는 모두 손님으로 들어온다. 이 창을 닫거나 Ctrl+C 하면 서버가 꺼진다 (세상은 Firebase 에 남는다).
#
#   server\start-server.bat 더블클릭  (또는 powershell -ExecutionPolicy Bypass -File server\start-server.ps1)
#   채널을 바꾸려면: -Channels 1111,2222
param(
  [string[]]$Channels = @('1111'),
  [int]$Port = 8090
)

$ErrorActionPreference = 'Stop'
$Root = Split-Path -Parent $PSScriptRoot           # 레포 폴더 (index.html 이 있는 곳)
$Here = $PSScriptRoot
$Logs = Join-Path $Here 'logs'
New-Item -ItemType Directory -Force $Logs | Out-Null

$Chrome = @(
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
  "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
) | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
if (-not $Chrome) { throw '크롬을 찾지 못했어요 (Google Chrome 설치 필요)' }

# 0) 예전에 켜 둔 서버가 남아 있으면 먼저 끈다
#    - 같은 채널의 크롬이 살아 있으면 새 크롬은 같은 프로필 폴더를 못 써서 바로 꺼지고, 옛 버전 게임이 계속 돈다
#    - 같은 포트의 웹 서버가 여러 개 겹쳐 뜨지 않게
function Stop-OldTree([int]$id) {
  # 자식(크롬 렌더러 등)까지 모두
  Get-CimInstance Win32_Process -Filter "ParentProcessId=$id" -ErrorAction SilentlyContinue | ForEach-Object { Stop-OldTree $_.ProcessId }
  Stop-Process -Id $id -Force -ErrorAction SilentlyContinue
}
$killed = $false
foreach ($ch in $Channels) {
  $old = Get-CimInstance Win32_Process -Filter "name='chrome.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -and $_.CommandLine.Contains("profile-$ch`"") } # 크롬이 스스로 업데이트하며 다시 켜지면 주소(server=)가 빠지므로 프로필 폴더로만 찾는다
  foreach ($p in $old) { Write-Host "예전 채널 $ch 서버를 끕니다 (pid $($p.ProcessId))"; Stop-OldTree $p.ProcessId; $killed = $true }
}
$oldWeb = Get-CimInstance Win32_Process -Filter "name='python.exe'" -ErrorAction SilentlyContinue |
  Where-Object { $_.CommandLine -and $_.CommandLine -match "http\.server\s+$Port\b" -and $_.CommandLine.Contains($Root) }
foreach ($p in $oldWeb) { Write-Host "예전 웹 서버를 끕니다 (pid $($p.ProcessId))"; Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue }
if ($killed -or $oldWeb) { Start-Sleep -Seconds 2 } # 로그 파일과 포트가 풀릴 때까지

# 1) 게임 파일을 이 컴퓨터 안에서만 보여 주는 웹 서버 (127.0.0.1: 밖에서는 못 들어온다)
$web = Start-Process python -ArgumentList '-m', 'http.server', $Port, '--bind', '127.0.0.1', '--directory', "`"$Root`"" `
  -WindowStyle Hidden -PassThru -RedirectStandardError (Join-Path $Logs 'web.log')
Start-Sleep -Seconds 1

# 2) 🖥️ 메인 서버 (기본 맵을 갖고 있다가 Firebase 에 올리고, 켜진 채널 목록을 본다) + 채널마다 화면 없는 크롬
#    (프로필 폴더를 따로 써서 저장소가 섞이지 않게)
# 서버 크롬 하나 켜기. 같은 프로필로 남아 있는 크롬은 먼저 끈다
#   (크롬이 스스로 업데이트하면 서버 크롬을 다시 켜는데, 그때 주소가 빠져서 빈 화면만 떠 있다 → 끄고 주소를 붙여 다시 켠다)
function Start-Srv($s) {
  $left = Get-CimInstance Win32_Process -Filter "name='chrome.exe'" -ErrorAction SilentlyContinue |
    Where-Object { $_.CommandLine -and $_.CommandLine.Contains("$($s.Prof)`"") }
  foreach ($p in $left) { Write-Host "남아 있는 $($s.Name) 크롬을 끕니다 (pid $($p.ProcessId))"; Stop-OldTree $p.ProcessId }
  if ($left) { Start-Sleep -Seconds 2 } # 프로필 폴더와 로그 파일이 풀릴 때까지
  $url = "http://127.0.0.1:$Port/index.html?$($s.Query)&t=$(Get-Date -Format yyyyMMddHHmmss)"
  $a = @(
    '--headless=new', "--user-data-dir=`"$($s.Prof)`"", '--no-first-run', '--no-default-browser-check',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
    '--disk-cache-size=1', '--enable-logging=stderr', '--v=0', $url
  )
  $s.Proc = Start-Process $Chrome -ArgumentList $a -WindowStyle Hidden -PassThru -RedirectStandardError $s.Log
  Write-Host "$($s.Name) 서버 켬  (기록: server\logs\$(Split-Path -Leaf $s.Log))"
}
$servers = @()
$servers += @{ Name = '메인'; Prof = (Join-Path $Here '.profile-main'); Query = 'main=1'; Log = (Join-Path $Logs 'main.log'); Proc = $null }
foreach ($ch in $Channels) {
  if ($ch -notmatch '^\d{4}$') { Write-Warning "채널 번호는 숫자 4자리: $ch"; continue }
  $servers += @{ Name = "채널 $ch"; Prof = (Join-Path $Here ".profile-$ch"); Query = "server=$ch"; Log = (Join-Path $Logs "$ch.log"); Proc = $null }
}
$first = $true
foreach ($s in $servers) {
  Start-Srv $s
  if ($first) { Start-Sleep -Seconds 3; $first = $false } # 기본 맵을 먼저 올리게 (메인 다음에 채널)
}

Write-Host ''
Write-Host '서버가 돌고 있어요. 이 창을 닫거나 Ctrl+C 를 누르면 꺼져요.'
Write-Host '크롬 서버가 꺼지면 (크롬 업데이트 등) 저절로 다시 켜요.'
try {
  while ($true) {
    Start-Sleep -Seconds 5
    foreach ($s in $servers) {
      if ($s.Proc -and $s.Proc.HasExited) {
        Write-Warning "$(Get-Date -Format HH:mm:ss) $($s.Name) 크롬 서버가 꺼졌어요 (pid $($s.Proc.Id)). 10초 뒤 다시 켜요."
        Start-Sleep -Seconds 10 # 크롬 업데이트가 끝나고 스스로 다시 켜질 때까지 기다렸다가
        Start-Srv $s
      }
    }
  }
} finally {
  foreach ($s in $servers) { if ($s.Proc -and -not $s.Proc.HasExited) { Stop-OldTree $s.Proc.Id } }
  if ($web -and -not $web.HasExited) { Stop-Process -Id $web.Id -Force -ErrorAction SilentlyContinue }
  Write-Host '서버를 껐어요.'
}
