$ErrorActionPreference = "Stop"

$AppDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$Port = 5055
$Url = "http://127.0.0.1:$Port"
$ServerPath = Join-Path $AppDir "server.py"
$VenvPython = Join-Path $AppDir ".venv\Scripts\python.exe"

function Test-PortOpen {
  param([int]$Port)
  try {
    $client = New-Object Net.Sockets.TcpClient
    $async = $client.BeginConnect("127.0.0.1", $Port, $null, $null)
    $ok = $async.AsyncWaitHandle.WaitOne(200, $false)
    if ($ok) {
      $client.EndConnect($async)
      $client.Close()
      return $true
    }
    $client.Close()
    return $false
  } catch {
    return $false
  }
}

$Python = $null
if (Test-Path -LiteralPath $VenvPython) {
  $Python = $VenvPython
} else {
  foreach ($candidate in @("python", "py", "python3")) {
    $command = Get-Command $candidate -ErrorAction SilentlyContinue
    if ($command) {
      $Python = $command.Source
      break
    }
  }
}

if (-not $Python) {
  throw "Python 3 실행 파일을 찾지 못했습니다. Python을 설치하거나 .venv를 생성해 주세요."
}

if (-not (Test-PortOpen -Port $Port)) {
  Start-Process -FilePath $Python -ArgumentList "`"$ServerPath`" --port $Port" -WorkingDirectory $AppDir -WindowStyle Hidden
  Start-Sleep -Milliseconds 800
}

Start-Process $Url
