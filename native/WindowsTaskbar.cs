using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;

public static class WindowsTaskbar
{
    internal const string AppId = "JasperSage.CodexPrism";
    internal const string HostMessage = "PRISM_CODEX_PROCESS ";
    private static readonly PropertyKey AppIdKey = new PropertyKey
    {
        Format = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"),
        Id = 5
    };
    private const ushort StringType = 31; // VT_LPWSTR

    [StructLayout(LayoutKind.Sequential, Pack = 4)]
    private struct PropertyKey
    {
        public Guid Format;
        public uint Id;
    }

    [StructLayout(LayoutKind.Explicit, Size = 24)]
    private struct PropertyVariant
    {
        [FieldOffset(0)] public ushort Type;
        [FieldOffset(8)] public IntPtr Text;
    }

    [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99")]
    [InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
    private interface IPropertyStore
    {
        void GetCount(out uint count);
        void GetAt(uint index, out PropertyKey key);
        void GetValue(ref PropertyKey key, out PropertyVariant value);
        void SetValue(ref PropertyKey key, ref PropertyVariant value);
        void Commit();
    }

    [ComImport, Guid("00021401-0000-0000-C000-000000000046")]
    private class ShellLink { }

    [DllImport("shell32.dll")]
    private static extern int SHGetPropertyStoreForWindow(IntPtr window, ref Guid iid,
        [MarshalAs(UnmanagedType.Interface)] out IPropertyStore store);

    [DllImport("user32.dll")]
    private static extern bool EnumWindows(EnumWindowsCallback callback, IntPtr state);

    [DllImport("user32.dll")]
    private static extern uint GetWindowThreadProcessId(IntPtr window, out int processId);

    [DllImport("user32.dll")]
    private static extern bool IsWindowVisible(IntPtr window);

    [DllImport("user32.dll")]
    private static extern IntPtr GetWindow(IntPtr window, uint relation);

    [DllImport("ole32.dll")]
    private static extern int PropVariantClear(ref PropertyVariant value);

    private delegate bool EnumWindowsCallback(IntPtr window, IntPtr state);

    private static void SetIdentity(IPropertyStore store, string id)
    {
        var key = AppIdKey;
        var value = new PropertyVariant();
        if (id != null)
        {
            value.Type = StringType;
            value.Text = Marshal.StringToCoTaskMemUni(id);
        }
        try { store.SetValue(ref key, ref value); }
        finally { PropVariantClear(ref value); }
    }

    public static void SetShortcutIdentity(string path, bool chatGptAlias)
    {
        var shortcut = new ShellLink();
        try
        {
            var file = (IPersistFile)shortcut;
            file.Load(path, 2); // STGM_READWRITE
            var store = (IPropertyStore)shortcut;
            SetIdentity(store, chatGptAlias ? AppId + ".ChatGPT" : AppId);
            store.Commit();
            file.Save(path, true);
        }
        finally { Marshal.ReleaseComObject(shortcut); }
    }

    private static IPropertyStore WindowStore(IntPtr window)
    {
        var iid = typeof(IPropertyStore).GUID;
        IPropertyStore store;
        Marshal.ThrowExceptionForHR(SHGetPropertyStoreForWindow(window, ref iid, out store));
        return store;
    }

    internal sealed class HostWindows
    {
        private const uint Owner = 4; // GW_OWNER
        private readonly Process host;
        private readonly Dictionary<IntPtr, string> windows = new Dictionary<IntPtr, string>();

        internal HostWindows(Process host) { this.host = host; }

        internal bool Refresh()
        {
            if (host.HasExited) return false;
            foreach (var window in new List<IntPtr>(windows.Keys))
            {
                int owner;
                if (GetWindowThreadProcessId(window, out owner) == 0 || owner != host.Id) windows.Remove(window);
            }
            bool registered = false;
            EnumWindows(delegate(IntPtr window, IntPtr state)
            {
                int owner;
                if (!IsWindowVisible(window) || GetWindow(window, Owner) != IntPtr.Zero ||
                    GetWindowThreadProcessId(window, out owner) == 0 || owner != host.Id ||
                    windows.ContainsKey(window)) return true;

                IPropertyStore store = null;
                try
                {
                    store = WindowStore(window);
                    var key = AppIdKey;
                    PropertyVariant value;
                    store.GetValue(ref key, out value);
                    string previous;
                    try { previous = value.Type == StringType ? Marshal.PtrToStringUni(value.Text) : null; }
                    finally { PropVariantClear(ref value); }
                    SetIdentity(store, AppId);
                    windows.Add(window, previous);
                    registered = true;
                }
                catch (COMException) { }
                finally { if (store != null) Marshal.ReleaseComObject(store); }
                return true;
            }, IntPtr.Zero);
            return registered;
        }

        internal void Restore()
        {
            if (host.HasExited) return;
            foreach (var item in windows)
            {
                int owner;
                if (GetWindowThreadProcessId(item.Key, out owner) == 0 || owner != host.Id) continue;
                IPropertyStore store = null;
                try
                {
                    store = WindowStore(item.Key);
                    SetIdentity(store, item.Value);
                }
                catch (COMException) { }
                finally { if (store != null) Marshal.ReleaseComObject(store); }
            }
        }
    }
}
