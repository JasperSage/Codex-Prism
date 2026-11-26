using System;
using System.Diagnostics;
using System.IO;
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
                (smoke ? " -Smoke" : " -Shortcut"))
            {
                WorkingDirectory = root,
                UseShellExecute = false,
                CreateNoWindow = true
            };
            using (Process launcher = Process.Start(start))
            {
                launcher.WaitForExit();
                int status = launcher.ExitCode;
                if (status != 0 && !smoke)
                {
                    string reason = status == 2 ? "Timed out waiting for Codex to close. Quit Codex and open Codex Prism again."
                        : "Codex Prism could not start (exit code " + status + "). Check the startup log or run Start-Native-Prism.cmd.";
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
}
