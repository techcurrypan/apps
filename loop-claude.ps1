# Run Claude Code until all phases are done.
# Stops only when: all phases are done (ALLDONE) or a spec decision is needed (DECISIONNEEDED).
# Everything else (usage limit, model or network errors, runs that made no progress) waits and retries.
# Waits grow 20 -> 40 -> 60 min while the same problem repeats, and go back to 20 after a commit.
# Keeps the PC awake while running. Every run's output is saved to a log file.
# Usage:
#   cd <the folder that holds this script>   (e.g. H:\git\apps)
#   Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process -Force
#   .\loop.ps1                               # Opus 5.5, effort high (default)
#   .\loop.ps1 -Model claude-sonnet-5-5      # use Sonnet 5.5 instead (lasts longer on usage, less deep)
#   .\loop.ps1 -Effort medium                # less thinking per run
param(
    [string]$Model  = "claude-opus-5-5",   # Needs Claude Code v2.1.280 or later.
    [ValidateSet("low", "medium", "high", "xhigh", "max")]
    [string]$Effort = "high"
)

# Do NOT use fable here: in -p mode, Fable can bill usage credits without asking.
if ($Model -match "(?i)fable|mythos") {
    Write-Host "Fable / Mythos models must not be used in this loop (-p mode can bill usage credits). Use claude-opus-5-5 or claude-sonnet-5-5." -ForegroundColor Red
    exit 1
}

$Repo       = Join-Path $PSScriptRoot "devlearn"   # devlearn next to this script (works on any drive)
$LogDir     = Join-Path $env:USERPROFILE "devlearn-loop-logs"   # outside the repository
$WaitSteps  = @(20, 40, 60)   # minutes; the last one repeats
$MaxRuns    = 3000
$PromptFile = "PROMPT.txt"

# Keep the PC awake (no sleep) while this script runs. Released when the window is closed.
Add-Type -Namespace Win32 -Name Power -MemberDefinition '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint esFlags);'
$ES_CONTINUOUS = [uint32]"0x80000000"; $ES_SYSTEM_REQUIRED = [uint32]"0x00000001"
[void][Win32.Power]::SetThreadExecutionState($ES_CONTINUOUS -bor $ES_SYSTEM_REQUIRED)

Set-Location $Repo
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null

if (-not (Test-Path $PromptFile)) {
    Write-Host "PROMPT.txt not found: $PromptFile" -ForegroundColor Red
    exit 1
}

$waitIndex = 0
function Wait-Backoff($why) {
    $min = $WaitSteps[[Math]::Min($script:waitIndex, $WaitSteps.Count - 1)]
    $script:waitIndex++
    Write-Host ("{0}  {1} Waiting {2} min, then resuming." -f (Get-Date -Format 'MM/dd HH:mm'), $why, $min) -ForegroundColor Yellow
    Start-Sleep -Seconds ($min * 60)
}

$noProgress = 0
for ($i = 1; $i -le $MaxRuns; $i++) {
    $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
    $log   = Join-Path $LogDir ("run-{0}-{1}.log" -f $stamp, $i)
    Write-Host ""
    Write-Host ("===== run {0}  {1}  model={2} effort={3}  log={4} =====" -f $i, (Get-Date -Format 'MM/dd HH:mm'), $Model, $Effort, $log) -ForegroundColor Cyan

    $before = (& git rev-parse HEAD 2>$null | Out-String).Trim()
    $prompt = Get-Content $PromptFile -Raw -Encoding UTF8
    $out = & claude -p $prompt --model $Model --effort $Effort --dangerously-skip-permissions 2>&1 | Out-String
    $out | Out-File -FilePath $log -Encoding utf8
    Write-Host $out
    $after = (& git rev-parse HEAD 2>$null | Out-String).Trim()

    # The run is told to print only the word, so look at its last line only.
    $last = (($out.Trim() -split "`r?`n") | Select-Object -Last 1).Trim()
    if ($last -match "^ALLDONE\W*$") {
        Write-Host "All phases are done." -ForegroundColor Green
        break
    }
    if ($last -match "^DECISIONNEEDED\W*$") {
        Write-Host ""
        Write-Host "A spec decision is needed." -ForegroundColor Magenta
        Write-Host ("1. Read the open items in {0}" -f (Join-Path $Repo "docs\decisions.md")) -ForegroundColor Magenta
        Write-Host "2. Write your decision in the same item (which option, and why if needed)." -ForegroundColor Magenta
        Write-Host "3. Run .\loop.ps1 again." -ForegroundColor Magenta
        break
    }
    if ($before -ne $after) {
        # The run made a commit: keep going, and reset the waits.
        $noProgress = 0
        $waitIndex = 0
        Start-Sleep -Seconds 30
        continue
    }
    # No new commit: find out why, then wait or retry.
    if ($out -match "(?i)usage limit|session limit|rate limit|hit your limit|limit reached|limit will reset|resets at|out of (credits|usage)|credit balance") {
        Wait-Backoff "Usage limit."
        continue
    }
    if ($out -match "(?i)not a recognized model|issue with the selected model|does not support this model|overloaded|API Error|ECONNRESET|ETIMEDOUT|fetch failed|network error") {
        Wait-Backoff "Model, API or network error (see the log)."
        continue
    }
    $noProgress++
    if ($noProgress -ge 2) {
        Wait-Backoff ("No new commit in {0} runs in a row (see the logs)." -f $noProgress)
    } else {
        Start-Sleep -Seconds 60
    }
}
