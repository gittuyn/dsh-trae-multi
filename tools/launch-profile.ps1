param(
  [Parameter(Mandatory = $true)][string]$Profile,
  [string]$Exe = ""
)
# Start the Trae CN client on its own user-data directory, so one account can be
# signed in there without touching any other account's login.
#
# The executable defaults to the per-user install location; override it when your
# Trae CN lives somewhere else:
#
#   .\launch-profile.ps1 -Profile "D:\Trae profiles\work" -Exe "D:\Apps\Trae CN\Trae CN.exe"

if ($Exe -eq "") {
  $Exe = Join-Path $env:LOCALAPPDATA "Programs\Trae CN\Trae CN.exe"
}
if (-not (Test-Path $Exe)) {
  Write-Error "Trae CN executable not found: $Exe`nPass -Exe with the full path to 'Trae CN.exe'."
  exit 1
}
Start-Process -FilePath $Exe -ArgumentList "--user-data-dir=$Profile"
Write-Output "launched with $Profile"
