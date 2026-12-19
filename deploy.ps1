# Deploy the Jongensfontein Stranddienste site (jongensinfo.co.za) from Windows PowerShell.
#
#   .\deploy.ps1                 save your changes to GitHub; Netlify then builds and publishes
#   .\deploy.ps1 "my message"    same, with your own commit message
#   .\deploy.ps1 -Direct         upload straight to Netlify with the Netlify CLI (skips GitHub)
#
# To see what would happen without doing it:  $env:DRY_RUN = 1; .\deploy.ps1
# If Windows blocks the script, run it like this instead:
#   powershell -ExecutionPolicy Bypass -File .\deploy.ps1

param(
  [string]$Message = "Update site",
  [switch]$Direct
)
$ErrorActionPreference = "Stop"
$SiteId = "31898db9-e6df-4e56-8b92-8dc340c388c4"   # Netlify project "jongensinfo"
Set-Location $PSScriptRoot

function Run {
  if ($env:DRY_RUN) { Write-Host "[dry run] $args"; return }
  & $args[0] $args[1..($args.Count - 1)]
  if ($LASTEXITCODE -ne 0) { throw "Command failed: $args" }
}

if ($Direct) {
  if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw "Node.js is needed: https://nodejs.org" }
  Write-Host "Building the photo list..."
  node build-gallery.js
  Write-Host "Collecting the site files..."
  if (Test-Path .deploy) { Remove-Item .deploy -Recurse -Force }
  New-Item -ItemType Directory .deploy | Out-Null
  Copy-Item *.html, style.css, emblem.png .deploy
  Copy-Item fotos .deploy\fotos -Recurse
  Remove-Item .deploy\fotos\LEES-MY.txt -ErrorAction SilentlyContinue
  Write-Host "Uploading to Netlify (log in when asked the first time)..."
  Run npx --yes netlify-cli deploy --prod --dir=.deploy --site $SiteId
  Remove-Item .deploy -Recurse -Force
  Write-Host "Done: https://jongensinfo.co.za"
  return
}

git rev-parse --is-inside-work-tree *> $null
if ($LASTEXITCODE -ne 0) { throw "Run this inside the jongensinfo folder." }
Write-Host "Fetching the latest from GitHub (photos you uploaded there are kept)..."
Run git pull --rebase --autostash origin main
Run git add -A
git diff --cached --quiet
if ($LASTEXITCODE -eq 0 -and -not $env:DRY_RUN) {
  Write-Host "No changes to save."
} else {
  Run git commit -m $Message
}
Run git push origin main
Write-Host "Pushed. Netlify builds and publishes in about a minute: https://jongensinfo.co.za"
