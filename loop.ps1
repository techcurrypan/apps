# Run from the apps root. -Check performs preflight only. -MaxRuns 1 runs one turn.
[CmdletBinding()]
param(
    [ValidateRange(1,3000)][int]$MaxRuns=3000,
    [ValidateSet("medium","high","xhigh")][string]$Effort="medium",
    [switch]$Check
)
$ErrorActionPreference = "Stop"
$entry = Join-Path $PSScriptRoot ".codex\loop\run.cjs"
$cli = Get-Command codex.cmd -ErrorAction SilentlyContinue
if ($cli) {
    $bin = Join-Path (Split-Path $cli.Source) "node_modules\@openai\codex\bin\codex.js"
}
if (!$bin -or !(Test-Path -LiteralPath $bin)) { $bin = (Get-Command codex.exe).Source }
if (!$Check -and !("DevlearnLoop.Power" -as [type])) {
    Add-Type -Namespace DevlearnLoop -Name Power -MemberDefinition '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint flags);'
}
try {
    if (!$Check) { [void][DevlearnLoop.Power]::SetThreadExecutionState([uint32]"0x80000001") }
    & node.exe $entry $bin $MaxRuns $Effort $(if ($Check) {"check"} else {"run"})
    $result = $LASTEXITCODE
} finally {
    if (!$Check) { [void][DevlearnLoop.Power]::SetThreadExecutionState([uint32]"0x80000000") }
}
exit $result
