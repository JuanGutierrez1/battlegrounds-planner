// Avisa cuál es el proceso de la ventana activa de Windows, para ocultar las marcas cuando
// Hearthstone no está al frente (por ejemplo, al hacer Alt+Tab). Usa un PowerShell de larga
// duración que consulta user32.dll, así no hace falta compilar módulos nativos.
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'

const SCRIPT = `
Add-Type @"
using System; using System.Runtime.InteropServices;
public static class Fg {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
}
"@
$last = ''
while ($true) {
  $procId = 0
  [void][Fg]::GetWindowThreadProcessId([Fg]::GetForegroundWindow(), [ref]$procId)
  $name = (Get-Process -Id $procId -ErrorAction SilentlyContinue).ProcessName
  if ($name -ne $last) { [Console]::Out.WriteLine($name); [Console]::Out.Flush(); $last = $name }
  Start-Sleep -Milliseconds 300
}
`

/** @param {(processName: string) => void} onChange */
export function watchForeground(onChange) {
  const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', SCRIPT], {
    windowsHide: true,
  })
  createInterface({ input: child.stdout }).on('line', (line) => onChange(line.trim()))
  child.on('error', (err) => console.error('[foreground]', err))
  return { stop: () => child.kill() }
}
