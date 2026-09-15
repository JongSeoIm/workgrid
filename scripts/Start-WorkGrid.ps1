$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$AppDir = Split-Path -Parent $ScriptDir
$Port = 5055
$Url = "http://127.0.0.1:$Port"
$ServerPath = Join-Path $AppDir "backend\server.py"
$PythonCandidates = @(
  (Join-Path $AppDir ".venv\Scripts\python.exe"),
  "python",
  "py"
)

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
foreach ($candidate in $PythonCandidates) {
  if ($candidate -eq "python" -or $candidate -eq "py") {
    $cmd = Get-Command $candidate -ErrorAction SilentlyContinue
    if ($cmd) {
      $Python = $candidate
      break
    }
  } elseif (Test-Path $candidate) {
    $Python = $candidate
    break
  }
}

if (-not $Python) {
  [System.Windows.MessageBox]::Show("Python 실행 파일을 찾지 못했습니다.", "WorkGrid Planner") | Out-Null
  exit 1
}

if (-not (Test-PortOpen -Port $Port)) {
  Start-Process -FilePath $Python -ArgumentList "`"$ServerPath`" --port $Port" -WorkingDirectory $AppDir -WindowStyle Hidden
  Start-Sleep -Milliseconds 800
}

Start-Process $Url
