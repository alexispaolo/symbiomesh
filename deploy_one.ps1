param(
  [Parameter(Mandatory=$true)][string]$SiteFolder,
  [Parameter(Mandatory=$true)][string]$ProjectName
)
$root = "C:\Users\alexi\ai_capital_challenge\projects\symbiomesh"
$vc = "C:\Users\alexi\ai_capital_challenge\deploy_cli\node_modules\.bin\vercel.cmd"
$dir = Join-Path "$root\deploy_out" $SiteFolder
Set-Location $dir
& $vc link --yes --project $ProjectName 2>&1
& $vc deploy --prod --yes 2>&1
