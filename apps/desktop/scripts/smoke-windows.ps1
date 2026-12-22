# Install with the built installer and launch the result, then launch the app from the zip. For a throwaway CI machine.
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$dir = Join-Path $env:RUNNER_TEMP 'travelai-installed'
$setup = Start-Process (Get-Item out/*.exe).FullName -ArgumentList '/S', "/D=$dir" -Wait -PassThru
if ($setup.ExitCode -ne 0) { throw "The installer ended with code $($setup.ExitCode)" }
Expand-Archive (Get-Item out/*.zip).FullName "$env:RUNNER_TEMP/travelai-zip"
foreach ($exe in "$dir/TravelAI.exe", "$env:RUNNER_TEMP/travelai-zip/TravelAI.exe") {
  if (-not (Test-Path $exe)) { throw "$exe is missing" }
  node scripts/smoke-packaged.mjs $exe
  if ($LASTEXITCODE -ne 0) { exit 1 }
}
