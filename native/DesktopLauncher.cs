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
            if (!File.Exists(script)) throw new FileNotFoundException("找不到浮光的启动文件。请重新运行安装包。");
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
                    string reason = status == 2 ? "等待 Codex 退出超时。请正常退出后，再打开 Codex Prism。"
                        : "浮光启动失败（退出码 " + status + "）。请查看启动日志，或用安装包里的 Start-Native-Prism.cmd 排查。";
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
