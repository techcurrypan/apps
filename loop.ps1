# Run Claude Code (Claude Opus 5.6) until all phases are done.
# Stops only when two fresh runs in a row say ALLDONE, or a spec decision is needed (DECISIONNEEDED).
# Also stops when the login has ended (sign in again with: claude auth login).
# A usage limit waits until the reset time that Claude Code shows, then resumes.
# Everything else (model or network errors, runs that made no progress) waits and retries.
# Waits grow 20 -> 40 -> 60 min while the same problem repeats, and go back to 20 after a commit.
# Keeps the PC awake while running. Every run's output is saved to a log file.
# Usage:
#   cd <the folder that holds this script>   (e.g. H:\git\apps)
#   Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process -Force
#   .\loop.ps1 -Check                        # only check the setup, start nothing
#   .\loop.ps1                               # Opus 5.6: building = medium, checking = high (default)
#   .\loop.ps1 -Effort high                  # building with high too (uses the limit faster)
# Checking = the judge, reviewer and examiner agents (effort: high in devlearn\.claude\agents)
#            and the last run that checks everything again after ALLDONE (-CheckEffort).
#   .\loop.ps1 -MaxRuns 1                    # one run only
param(
    [string]$Model  = "claude-opus-5-6",   # Needs Claude Code 2.1.354 or later.
    [ValidateSet("low", "medium", "high", "xhigh", "max")]
    [string]$Effort = "medium",            # for building
    [ValidateSet("low", "medium", "high", "xhigh", "max")]
    [string]$CheckEffort = "high",         # for the final check run after ALLDONE
    [ValidateRange(1, 3000)]
    [int]$MaxRuns   = 3000,
    [switch]$Check
)

# Do NOT use fable here: in -p mode, Fable can bill usage credits without asking.
if ($Model -match "(?i)fable|mythos") {
    Write-Host "Fable / Mythos models must not be used in this loop (-p mode can bill usage credits). Use claude-opus-5-6." -ForegroundColor Red
    exit 1
}

$Repo       = Join-Path $PSScriptRoot "devlearn"   # devlearn next to this script (works on any drive)
$LogDir     = Join-Path $env:USERPROFILE "devlearn-loop-logs"   # outside the repository
$WaitSteps  = @(20, 40, 60)   # minutes; the last one repeats
$PromptFile = Join-Path $Repo "PROMPT.txt"
$MinVersion = [version]"2.1.354"

# ---- Checks before starting ----
if (-not (Get-Command claude -ErrorAction SilentlyContinue)) {
    Write-Host "Claude Code (claude) was not found. Install it, open a new window, and try again." -ForegroundColor Red
    exit 1
}
$versionText = (& claude --version 2>$null | Out-String).Trim()
if ($versionText -notmatch "(\d+\.\d+\.\d+)") {
    Write-Host "Could not read the Claude Code version: $versionText" -ForegroundColor Red
    exit 1
}
$version = [version]$Matches[1]
if ($version -lt $MinVersion) {
    Write-Host ("Claude Code {0} is too old for {1}. Run: claude update   (needs {2} or later)" -f $version, $Model, $MinVersion) -ForegroundColor Red
    exit 1
}
# The rules, the baseline sample and the guard that the runs depend on.
$needed = @(
    "PROMPT.txt",
    "CLAUDE.md",
    "docs\learn-standard.md",
    "docs\user-instructions.md",
    "docs\prototype\learn\FROZEN.sha256",
    "docs\prototype\learn\learn13\src\ai-001.js",
    ".claude\settings.json",
    ".claude\hooks\guard.mjs",
    ".claude\agents\judge.md",
    ".claude\agents\reviewer.md",
    ".claude\skills\build-lesson\SKILL.md",
    "docs\lesson-rules.md",
    "docs\stage-reading.md"
)
foreach ($n in $needed) {
    if (-not (Test-Path -LiteralPath (Join-Path $Repo $n))) {
        Write-Host ("Missing file: {0}" -f (Join-Path $Repo $n)) -ForegroundColor Red
        exit 1
    }
}
if ($env:DEVLEARN_GUARD_EDIT -eq "1") {
    Write-Host "DEVLEARN_GUARD_EDIT is 1, so the guard can be edited. Clear it first: Remove-Item Env:DEVLEARN_GUARD_EDIT" -ForegroundColor Red
    exit 1
}
foreach ($a in @("judge", "reviewer", "examiner")) {
    $agentFile = Join-Path $Repo ".claude\agents\$a.md"
    if (-not (Select-String -LiteralPath $agentFile -Pattern "^effort:\s*high\s*$" -Quiet)) {
        Write-Host ("No 'effort: high' in {0}. Put the new version of this file there first." -f $agentFile) -ForegroundColor Red
        exit 1
    }
}
# The new guard: lint, type check and tests before every push, and no reading of .env files.
$guardFile = Join-Path $Repo ".claude\hooks\guard.mjs"
if (-not (Select-String -LiteralPath $guardFile -SimpleMatch '["test", 300_000' -Quiet)) {
    Write-Host ("No test check before push in {0}. Put the new version of this file there first." -f $guardFile) -ForegroundColor Red
    exit 1
}
$judgeFile = Join-Path $Repo ".claude\agents\judge.md"
if (-not (Select-String -LiteralPath $judgeFile -SimpleMatch '26.9' -Quiet)) {
    Write-Host ("No 3-round rule (26.9) in {0}. Put the new version of this file there first." -f $judgeFile) -ForegroundColor Red
    exit 1
}
$settingsFile = Join-Path $Repo ".claude\settings.json"
if (-not (Select-String -LiteralPath $settingsFile -SimpleMatch 'Read(.env)' -Quiet)) {
    Write-Host ("No .env read block in {0}. Put the new version of this file there first." -f $settingsFile) -ForegroundColor Red
    exit 1
}
# This variable would override the effort of every run and every agent, so it is not used here.
if ($env:CLAUDE_CODE_EFFORT_LEVEL) {
    Write-Host "CLAUDE_CODE_EFFORT_LEVEL is set. It is cleared in this window so that checking stays high." -ForegroundColor Yellow
    Remove-Item Env:CLAUDE_CODE_EFFORT_LEVEL
}
Write-Host ("Ready. Claude Code {0}  model={1}  building={2}  checking={3}" -f $version, $Model, $Effort, $CheckEffort) -ForegroundColor Green
if ($Check) { exit 0 }

# Read the Japanese output of claude correctly in the log files.
try { [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false } catch { }

# Keep the PC awake (no sleep) while this script runs. Released at the end or when the window is closed.
if (-not ("Win32.Power" -as [type])) {
    Add-Type -Namespace Win32 -Name Power -MemberDefinition '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint esFlags);'
}
$ES_CONTINUOUS = [uint32]"0x80000000"; $ES_SYSTEM_REQUIRED = [uint32]"0x00000001"
[void][Win32.Power]::SetThreadExecutionState($ES_CONTINUOUS -bor $ES_SYSTEM_REQUIRED)

New-Item -ItemType Directory -Force -Path $LogDir | Out-Null

$waitIndex = 0
function Wait-Backoff($why) {
    $min = $WaitSteps[[Math]::Min($script:waitIndex, $WaitSteps.Count - 1)]
    $script:waitIndex++
    Write-Host ("{0}  {1} Waiting {2} min, then resuming." -f (Get-Date -Format 'MM/dd HH:mm'), $why, $min) -ForegroundColor Yellow
    Start-Sleep -Seconds ($min * 60)
}

# Minutes until the time in "resets 5:40am" or "resets Jan 2, 3pm" (the last one in the text). 0 = no time found.
function Get-ResetMinutes($text) {
    $all = [regex]::Matches($text, "(?i)resets\s+(?:at\s+)?(?:([a-z]{3})[a-z]*\s+(\d{1,2}),?\s+(?:at\s+)?)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)")
    if ($all.Count -eq 0) { return 0 }
    $g = $all[$all.Count - 1].Groups
    $hour = ([int]$g[3].Value) % 12
    if ($g[5].Value -ieq "pm") { $hour += 12 }
    $minute = 0
    if ($g[4].Success) { $minute = [int]$g[4].Value }
    $now = Get-Date
    if ($g[1].Success) {
        $names = @("jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec")
        $month = [array]::IndexOf($names, $g[1].Value.ToLowerInvariant()) + 1
        if ($month -lt 1) { return 0 }
        $at = Get-Date -Year $now.Year -Month $month -Day ([int]$g[2].Value) -Hour $hour -Minute $minute -Second 0
        if ($at -lt $now.AddDays(-30)) { $at = $at.AddYears(1) }
    } else {
        $at = $now.Date.AddHours($hour).AddMinutes($minute)
        if ($at -lt $now) { $at = $at.AddDays(1) }
        # Without a date the reset is only hours away. A longer wait means that the time has just passed.
        if (($at - $now).TotalHours -gt 12) { return 2 }
    }
    $min = [int][Math]::Ceiling(($at - $now).TotalMinutes) + 2
    if ($min -lt 2) { return 2 }
    return [Math]::Min($min, 360)   # look again at least every 6 hours
}

function Wait-Limit($text) {
    $min = Get-ResetMinutes $text
    if ($min -le 0) { Wait-Backoff "Usage limit."; return }
    $until = (Get-Date).AddMinutes($min)
    Write-Host ("{0}  Usage limit. Waiting until {1}, then resuming." -f (Get-Date -Format 'MM/dd HH:mm'), $until.ToString('MM/dd HH:mm')) -ForegroundColor Yellow
    Start-Sleep -Seconds ($min * 60)
}

Push-Location $Repo
try {
    $noProgress = 0
    $doneCount  = 0   # fresh runs in a row that said ALLDONE
    for ($i = 1; $i -le $MaxRuns; $i++) {
        $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
        $log   = Join-Path $LogDir ("run-{0}-{1}.log" -f $stamp, $i)
        # After the first ALLDONE, the next run only has to check everything again.
        $runEffort = if ($doneCount -ge 1) { $CheckEffort } else { $Effort }
        Write-Host ""
        Write-Host ("===== run {0}  {1}  model={2} effort={3}  log={4} =====" -f $i, (Get-Date -Format 'MM/dd HH:mm'), $Model, $runEffort, $log) -ForegroundColor Cyan

        $before = (& git rev-parse HEAD 2>$null | Out-String).Trim()
        $prompt = Get-Content -LiteralPath $PromptFile -Raw -Encoding UTF8
        $out = & claude -p $prompt --model $Model --effort $runEffort --dangerously-skip-permissions 2>&1 | Out-String
        $out | Out-File -FilePath $log -Encoding utf8
        Write-Host $out
        $after = (& git rev-parse HEAD 2>$null | Out-String).Trim()

        # The run is told to print only the word, so look at its last line only.
        $last = (($out.Trim() -split "`r?`n") | Select-Object -Last 1).Trim()
        if ($last -match "^ALLDONE\W*$") {
            # One run's word is not enough: a fresh run must check everything again and agree.
            $doneCount++
            if ($doneCount -ge 2) {
                Write-Host "All phases are done (two fresh runs in a row agree)." -ForegroundColor Green
                break
            }
            Write-Host "ALLDONE once. Checking everything again with a fresh run." -ForegroundColor Green
            $noProgress = 0
            Start-Sleep -Seconds 30
            continue
        }
        if ($last -match "^DECISIONNEEDED\W*$") {
            Write-Host ""
            Write-Host "A spec decision is needed." -ForegroundColor Magenta
            Write-Host ("1. Read the open items in {0}" -f (Join-Path $Repo "docs\decisions.md")) -ForegroundColor Magenta
            Write-Host "2. Write your decision in the same item (which option, and why if needed)." -ForegroundColor Magenta
            Write-Host "3. Run .\loop.ps1 again." -ForegroundColor Magenta
            break
        }
        # The messages of Claude Code itself come last, so look at the end only (a report may talk about limits too).
        $tail = (($out.Trim() -split "`r?`n") | Where-Object { $_.Trim() } | Select-Object -Last 3) -join "`n"
        if ($tail -match "(?i)failed to authenticate|claude auth login|please run /login|not logged in|oauth token has expired") {
            Write-Host ""
            Write-Host "The login has ended. Sign in again, then start the loop again:" -ForegroundColor Red
            Write-Host "  claude auth login" -ForegroundColor Red
            Write-Host "  .\loop.ps1" -ForegroundColor Red
            break
        }
        if ($tail -match "(?i)hit your .{0,20}limit|usage limit reached|session limit reached") {
            if ($before -ne $after) {
                $doneCount = 0
                $noProgress = 0
                $waitIndex = 0
            }
            Wait-Limit $tail
            continue
        }
        if ($before -ne $after) {
            # The run made a commit: keep going, and reset the waits.
            $doneCount = 0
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
        $doneCount = 0
        $noProgress++
        if ($noProgress -ge 2) {
            Wait-Backoff ("No new commit in {0} runs in a row (see the logs)." -f $noProgress)
        } else {
            Start-Sleep -Seconds 60
        }
    }
} finally {
    Pop-Location
    [void][Win32.Power]::SetThreadExecutionState($ES_CONTINUOUS)
}
