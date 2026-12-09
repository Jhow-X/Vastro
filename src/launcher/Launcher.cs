using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;

[assembly: AssemblyTitle("Vastro")]
[assembly: AssemblyProduct("Vastro")]
[assembly: AssemblyDescription("Canvas para caneta com reconhecimento de formas e escrita")]
[assembly: AssemblyVersion("1.2.0.0")]

static class Program
{
    [STAThread]
    static void Main()
    {
        // Extrai o app embutido para %LOCALAPPDATA%\Vastro (sempre sobrescreve, para atualizações valerem).
        // Os recursos se chamam pelo caminho relativo: "vastro-server.ps1", "app/index.html", "app/js/core.js"...
        string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Vastro");
        string appDir = Path.Combine(dir, "app");
        // pasta de quando o app se chamava Tinta (os quadros não ficam nela, ficam no Edge)
        string old = Path.Combine(Path.GetDirectoryName(dir), "Tinta");
        try { if (Directory.Exists(old)) Directory.Delete(old, true); } catch (Exception) { }
        try { if (Directory.Exists(appDir)) Directory.Delete(appDir, true); } catch (IOException) { } // arquivos antigos que sumiram do app
        Assembly asm = Assembly.GetExecutingAssembly();
        foreach (string name in asm.GetManifestResourceNames())
        {
            string target = Path.Combine(dir, name.Replace('/', Path.DirectorySeparatorChar));
            Directory.CreateDirectory(Path.GetDirectoryName(target));
            using (Stream src = asm.GetManifestResourceStream(name))
            using (FileStream dst = File.Create(target))
                src.CopyTo(dst);
        }
        // Liga o servidor local, que abre a janela do app
        var psi = new ProcessStartInfo("powershell.exe",
            "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File \"" + Path.Combine(dir, "vastro-server.ps1") + "\"")
        {
            UseShellExecute = false,
            CreateNoWindow = true
        };
        Process.Start(psi);
    }
}
