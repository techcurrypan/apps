# Copies the Claude Code harness files into place (safe to run again; an existing .bak is never overwritten).
#   cd H:\git\apps\_claude-setup
#   powershell -ExecutionPolicy Bypass -File .\install.ps1
# What it does:
#   devlearn\.claude\hooks\guard.mjs     PreToolUse guard (blocks the "never do" rules of devlearn\CLAUDE.md)
#   devlearn\.claude\settings.json       registers the guard hook and the plugins
#                                        (typescript-lsp, svelte); old file kept as .bak
#   devlearn\.claude\agents\*.md         learner / examiner / judge / reviewer subagents
#   .claude\settings.local.json          playwright tools unblocked (old file kept as .bak)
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
$proj = Join-Path $app ".claude\settings.json"
if ((Test-Path $proj) -and -not (Test-Path ($proj + ".bak"))) {
    Copy-Item -LiteralPath $proj -Destination ($proj + ".bak") -Force
    Write-Host ("backup  {0}.bak" -f $proj) -ForegroundColor DarkGray
}
Put "settings.json"    $proj
foreach ($a in "learner", "examiner", "judge", "reviewer") {
    Put ("agents\{0}.md" -f $a) (Join-Path $app (".claude\agents\{0}.md" -f $a))
}

$local = Join-Path $root ".claude\settings.local.json"
if ((Test-Path $local) -and -not (Test-Path ($local + ".bak"))) {
    Copy-Item -LiteralPath $local -Destination ($local + ".bak") -Force
    Write-Host ("backup  {0}.bak" -f $local) -ForegroundColor DarkGray
}
Put "settings.local.json" $local

# Smoke test: the guard must block a local deploy and allow a normal edit.
# (Windows PowerShell turns a native stderr line into an error; do not stop on it.)
$ErrorActionPreference = "Continue"
$deny  = '{"tool_name":"Bash","tool_input":{"command":"npx wrangler deploy"}}'  | node (Join-Path $app ".claude\hooks\guard.mjs") 2>$null; $d = $LASTEXITCODE
$allow = '{"tool_name":"Read","tool_input":{"file_path":"x"}}'                  | node (Join-Path $app ".claude\hooks\guard.mjs") 2>$null; $a = $LASTEXITCODE
if ($d -eq 2 -and $a -eq 0) {
    Write-Host "guard hook OK (deploy blocked, read allowed)" -ForegroundColor Green
} else {
    Write-Host ("guard hook check FAILED (deploy exit {0}, read exit {1}). Is node on PATH?" -f $d, $a) -ForegroundColor Red
}
# typescript-lsp plugin needs the language server on PATH (not installed by this script).
if (-not (Get-Command typescript-language-server -ErrorAction SilentlyContinue)) {
    Write-Host "typescript-language-server not found. For the typescript-lsp plugin, run:" -ForegroundColor Yellow
    Write-Host "  npm install -g typescript-language-server typescript" -ForegroundColor Yellow
}
Write-Host "Done. Start Claude Code in devlearn, trust the folder, then check /plugin, /hooks and /agents."
