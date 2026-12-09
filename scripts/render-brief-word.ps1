param([string]$InputDocument, [string]$OutputPdf)
$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
$document = $null
try {
  $document = $word.Documents.Open($InputDocument, $false, $true)
  $document.ExportAsFixedFormat($OutputPdf, 17)
} finally {
  if ($null -ne $document) { $document.Close(0) }
  $word.Quit()
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($word)
}
