param([Parameter(Mandatory=$true)][string]$TailwindExe)
$ErrorActionPreference = 'Stop'
$taskCompiler = (Resolve-Path -LiteralPath $TailwindExe).Path
Push-Location -LiteralPath $PSScriptRoot
try {
    & $taskCompiler -c tailwind.config.js -i tailwind.input.css -o assets/tailwind.css --minify
    if ($LASTEXITCODE -ne 0) { throw 'Tailwind CSS build failed.' }
} finally {
    Pop-Location
}
