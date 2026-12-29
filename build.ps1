$ErrorActionPreference = 'Stop'
$outputDir = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot 'outputs'))
$html = Join-Path $outputDir '焰语.html'
$exe = Join-Path $outputDir '焰语.exe'
$icon = Join-Path $PSScriptRoot 'brand.ico'
$source = Join-Path $PSScriptRoot 'Launcher.cs'
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (!(Test-Path -LiteralPath $csc -PathType Leaf)) {
    $csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework\v4.0.30319\csc.exe'
}
if (!(Test-Path -LiteralPath $csc -PathType Leaf)) { throw '找不到 .NET Framework 4 编译器。' }
if ((Get-Item -LiteralPath $html).Length -eq 0) { throw '离线页面为空。' }

$options = @(
    '/noconfig', '/nologo', '/target:winexe', '/platform:anycpu', '/optimize+', '/codepage:65001',
    '/reference:System.dll', '/reference:System.Windows.Forms.dll',
    "/out:$exe", "/resource:$html,SkywishStudio.html"
)
if (Test-Path -LiteralPath $icon -PathType Leaf) { $options += "/win32icon:$icon" }
& $csc @options $source
if ($LASTEXITCODE -ne 0) { throw "编译失败，退出码 $LASTEXITCODE" }
Write-Output $exe


