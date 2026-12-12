# Copies the Claude Code harness files into place (run once by hand).
#   cd H:\git\apps\_claude-setup
#   powershell -ExecutionPolicy Bypass -File .\install.ps1
# What it does:
#   devlearn\.claude\hooks\guard.mjs     PreToolUse guard (blocks the "never do" rules of devlearn\CLAUDE.md)
#   devlearn\.claude\settings.json       registers the guard hook
#   devlearn\.claude\agents\*.md         learner / examiner / judge / reviewer subagents
#   .claude\settings.local.json          playwright plugin turned off (old file kept as .bak)
# Afterwards this _claude-setup folder can be deleted.
$ErrorActionPreference = "Stop"
$src  = $PSScriptRoot
$root = Split-Path $src -Parent
$app  = Join-Path $root "devlearn"

function Put($from, $to) {
    New-Item -ItemType Directory -Force -Path (Split-Path $to -Parent) | Out-Null
    Copy-Item -LiteralPath (Join-Path $src $from) -Destination $to -Force
    Write-Host ("copied  {0}" -f $to) -ForegroundColor Green
}

Put "hooks\guard.mjs"  (Join-Path $app ".claude\hooks\guard.mjs")
Put "settings.json"    (Join-Path $app ".claude\settings.json")
foreach ($a in "learner", "examiner", "judge", "reviewer") {
    Put ("agents\{0}.md" -f $a) (Join-Path $app (".claude\agents\{0}.md" -f $a))
}

$local = Join-Path $root ".claude\settings.local.json"
if (Test-Path $local) {
    Copy-Item -LiteralPath $local -Destination ($local + ".bak") -Force
    Write-Host ("backup  {0}.bak" -f $local) -ForegroundColor DarkGray
}
Put "settings.local.json" $local

# Smoke test: the guard must block a local deploy and allow a normal edit.
$deny  = '{"tool_name":"Bash","tool_input":{"command":"npx wrangler deploy"}}'  | node (Join-Path $app ".claude\hooks\guard.mjs") 2>$null; $d = $LASTEXITCODE
$allow = '{"tool_name":"Read","tool_input":{"file_path":"x"}}'                  | node (Join-Path $app ".claude\hooks\guard.mjs") 2>$null; $a = $LASTEXITCODE
if ($d -eq 2 -and $a -eq 0) {
    Write-Host "guard hook OK (deploy blocked, read allowed)" -ForegroundColor Green
} else {
    Write-Host ("guard hook check FAILED (deploy exit {0}, read exit {1}). Is node on PATH?" -f $d, $a) -ForegroundColor Red
}
Write-Host "Done. In Claude Code (started in devlearn), check with /hooks and /agents."
