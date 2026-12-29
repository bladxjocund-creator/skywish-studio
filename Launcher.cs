using System;
using System.ComponentModel;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Security.Cryptography;
using System.Windows.Forms;

[assembly: AssemblyTitle("焰语")]
[assembly: AssemblyProduct("焰语")]
[assembly: AssemblyVersion("1.0.0.0")]

internal static class Launcher
{
    private static string Digest(Stream stream)
    {
        using (SHA256 hash = SHA256.Create())
            return BitConverter.ToString(hash.ComputeHash(stream)).Replace("-", "").ToLowerInvariant();
    }

    private static void RejectLink(string path)
    {
        if ((File.GetAttributes(path) & FileAttributes.ReparsePoint) != 0)
            throw new IOException("为保护本地文件，无法使用链接路径。\n" + path);
    }

    private static string PreparePage(string directory)
    {
        Directory.CreateDirectory(directory);
        RejectLink(directory);
        using (Stream page = Assembly.GetExecutingAssembly().GetManifestResourceStream("SkywishStudio.html"))
        {
            if (page == null || page.Length == 0) throw new InvalidDataException("程序缺少内嵌页面。");
            // Each build with different page content gets its own stable file URL.
            string digest = Digest(page);
            string path = Path.Combine(directory, "studio-" + digest + ".html");
            if (!File.Exists(path))
            {
                string temp = Path.Combine(directory, Guid.NewGuid().ToString("N") + ".tmp");
                using (FileStream output = new FileStream(temp, FileMode.CreateNew, FileAccess.Write, FileShare.None))
                {
                    page.Position = 0;
                    page.CopyTo(output);
                }
                try { File.Move(temp, path); }
                catch (IOException)
                {
                    if (!File.Exists(path)) throw;
                    File.Delete(temp); // A concurrent launch published the page first.
                }
            }
            RejectLink(path);
            using (FileStream cached = File.OpenRead(path))
                if (cached.Length != page.Length || Digest(cached) != digest)
                    throw new InvalidDataException("离线页面校验失败。请移走此文件后重新启动。\n" + path);
            return path;
        }
    }

    private static void OpenPage(string path)
    {
        string url = new Uri(path).AbsoluteUri;
        string[] roots = {
            Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles),
            Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86)
        };
        foreach (string browser in new[] { @"Microsoft\Edge\Application\msedge.exe", @"Google\Chrome\Application\chrome.exe" })
        foreach (string root in roots)
        {
            if (String.IsNullOrEmpty(root)) continue;
            string exe = Path.Combine(root, browser);
            if (!File.Exists(exe)) continue;
            try
            {
                Process.Start(new ProcessStartInfo(exe, "--app=\"" + url + "\"") {
                    UseShellExecute = false, WorkingDirectory = Path.GetDirectoryName(exe)
                });
                return;
            }
            catch (Win32Exception) { } // Try the next browser, then the registered HTML handler.
        }
        Process.Start(new ProcessStartInfo(path) { UseShellExecute = true, Verb = "open" });
    }

    [STAThread]
    private static int Main()
    {
        try
        {
            string local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            if (String.IsNullOrEmpty(local)) throw new IOException("找不到本地应用数据目录。");
            OpenPage(PreparePage(Path.Combine(local, "SkywishStudio")));
            return 0;
        }
        catch (Exception error)
        {
            MessageBox.Show("无法打开焰语。\n" + error.Message + "\n也可用浏览器打开焰语.html。",
                "焰语", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }
}

