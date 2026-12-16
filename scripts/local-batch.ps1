param([Parameter(Mandatory=$true)][string]$Turn,[Parameter(Mandatory=$true)][string]$File)
& node.exe (Join-Path $PSScriptRoot 'llm.cjs') batch $Turn $File
exit $LASTEXITCODE
