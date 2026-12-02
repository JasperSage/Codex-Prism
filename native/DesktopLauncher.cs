using System;
using System.Diagnostics;
using System.IO;
using System.Threading;
using System.Windows.Forms;

internal static class DesktopLauncher
{
    private const string Title = "Codex Prism";

    [STAThread]
    private static int Main(string[] args)
    {
        bool smoke = args.Length == 1 && args[0] == "--smoke";
        string root = AppDomain.CurrentDomain.BaseDirectory;
        string script = Path.Combine(root, "native", "Start-Native.ps1");
        string shell = Path.Combine(Environment.SystemDirectory, "WindowsPowerShell", "v1.0", "powershell.exe");
        string log = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "Tideglass", "native-launch.log");

        try
        {
            if (!File.Exists(script)) throw new FileNotFoundException("A startup file is missing. Run the Codex Prism installer again.");
            var start = new ProcessStartInfo(shell, "-NoProfile -NonInteractive -File \"" + script + "\"" +
                (smoke ? " -Smoke" : " -Shortcut -WaitSeconds 600"))
            {
                WorkingDirectory = root,
                UseShellExecute = false,
                CreateNoWindow = true,
                RedirectStandardOutput = !smoke
            };
            if (!smoke) start.EnvironmentVariables["CODEX_PRISM_TASKBAR"] = "1";
            using (Process launcher = Process.Start(start))
            {
                if (smoke) launcher.WaitForExit();
                else WaitWithTaskbarIdentity(launcher, log);
                int status = launcher.ExitCode;
                if (status != 0 && !smoke)
                {
                    string reason = status == 2 ? "Timed out waiting for Codex to close. Quit Codex and open Codex Prism again."
                        : "Codex Prism stopped (exit code " + status + "). Open ChatGPT from Start to continue in the original app.";
                    MessageBox.Show(reason + Environment.NewLine + log, Title, MessageBoxButtons.OK, MessageBoxIcon.Warning);
                }
                return status;
            }
        }
        catch (Exception error)
        {
            if (!smoke) MessageBox.Show(error.Message, Title, MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

    private static void WaitWithTaskbarIdentity(Process launcher, string log)
    {
        int hostId = 0;
        launcher.OutputDataReceived += delegate(object sender, DataReceivedEventArgs message)
        {
            int id;
            if (message.Data != null && message.Data.StartsWith(WindowsTaskbar.HostMessage, StringComparison.Ordinal) &&
                int.TryParse(message.Data.Substring(WindowsTaskbar.HostMessage.Length), out id) && id > 0)
                Interlocked.CompareExchange(ref hostId, id, 0);
        };
        launcher.BeginOutputReadLine();
        Process host = null;
        WindowsTaskbar.HostWindows windows = null;
        bool reported = false;
        try
        {
            while (!launcher.WaitForExit(500))
            {
                int id = Volatile.Read(ref hostId);
                if (id <= 0) continue;
                if (host == null)
                {
                    host = Process.GetProcessById(id);
                    if (host.SessionId != launcher.SessionId || host.StartTime < launcher.StartTime ||
                        !host.ProcessName.Equals("ChatGPT", StringComparison.OrdinalIgnoreCase)) break;
                    windows = new WindowsTaskbar.HostWindows(host);
                }
                if (windows.Refresh() && !reported)
                {
                    WriteLaunchLog(log, "The ChatGPT window is grouped with the Codex Prism taskbar shortcut.");
                    reported = true;
                }
            }
        }
        catch (Exception error)
        {
            WriteLaunchLog(log, "The taskbar shortcut could not be associated with this window. " + error.Message);
        }
        finally
        {
            if (windows != null) windows.Restore();
            if (host != null) host.Dispose();
        }
        launcher.WaitForExit();
    }

    private static void WriteLaunchLog(string log, string message)
    {
        try { File.AppendAllText(log, DateTimeOffset.Now.ToString("o") + " [taskbar] " + message + Environment.NewLine); }
        catch (IOException) { }
        catch (UnauthorizedAccessException) { }
    }
}
