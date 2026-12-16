param([string]$Turn,[string]$Transcript)
$parameters = @('report')
if ($Turn) { $parameters += $Turn }
if ($Transcript) {
 if (!$Turn) { throw 'Turn is required with Transcript' }
 $parameters += $Transcript
}
& node.exe (Join-Path $PSScriptRoot 'llm.cjs') @parameters
exit $LASTEXITCODE
