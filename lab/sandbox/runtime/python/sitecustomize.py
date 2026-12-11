"""Defense-in-depth guard loaded into every student Python process (via PYTHONPATH).

Uses PEP 578 audit hooks to deny: spawning processes, writing outside the workspace, reading
outside the workspace/interpreter, non-loopback network connections (except explicitly
allowed hosts such as the lab database), and native library loading.

NOTE: audit hooks are a guard rail, not a security boundary. Real isolation comes from the
container (SANDBOX_ISOLATION=docker). Process mode is for local development only.
"""
import os
import sys

_work = os.path.realpath(os.environ.get("CY_WORK", os.getcwd()))
_read_roots = [os.path.realpath(p) for p in os.environ.get("CY_ALLOW_READ", "").split(os.pathsep) if p]
for _p in {sys.prefix, sys.base_prefix, sys.exec_prefix, sys.base_exec_prefix, os.path.dirname(os.__file__)}:
    _read_roots.append(os.path.realpath(_p))
_allowed_hosts = {"127.0.0.1", "::1", "localhost", "0.0.0.0", ""} | {
    h for h in os.environ.get("CY_ALLOW_HOSTS", "").split(",") if h
}
_BLOCKED = {
    "subprocess.Popen", "os.system", "os.exec", "os.posix_spawn", "os.spawn", "os.fork",
    "os.forkpty", "os.startfile",
    "pty.spawn", "os.kill", "os.killpg",
}


def _under(path: str, roots) -> bool:
    for r in roots:
        if path == r or path.startswith(r + os.sep):
            return True
    return False


_SAFE_DLLS = {"kernel32", "ws2_32", "ntdll", "user32", "advapi32", "msvcrt", "ucrtbase", "iphlpapi", "mswsock", "bcrypt", "crypt32", "secur32", "shell32", "ole32", "rpcrt4", "shlwapi"}


def _hook(event: str, args) -> None:
    if event == "ctypes.dlopen":
        # asyncio on Windows loads a few system DLLs; allow only those, never arbitrary native code.
        name = os.path.basename(str(args[0] or "")).lower()
        if name.endswith(".dll"):
            name = name[:-4]
        if name not in _SAFE_DLLS and name != "":
            raise PermissionError(f"Codyssey sandbox: loading native library {name!r} is not allowed")
        return
    if event == "ctypes.dlsym":
        return
    if event in _BLOCKED:
        raise PermissionError(f"Codyssey sandbox: '{event}' is not allowed in labs")
    if event == "open":
        target = args[0]
        if not isinstance(target, (str, bytes, os.PathLike)):
            return
        try:
            path = os.path.realpath(os.fsdecode(target))
        except Exception:
            return
        mode = args[1] if len(args) > 1 and args[1] else "r"
        flags = args[2] if len(args) > 2 and isinstance(args[2], int) else 0
        writing = any(c in str(mode) for c in "wax+") or bool(
            flags & (os.O_WRONLY | os.O_RDWR | os.O_CREAT | os.O_APPEND | os.O_TRUNC)
        )
        if writing:
            if not _under(path, [_work]) and path not in (os.devnull, os.path.realpath(os.devnull)):
                raise PermissionError(f"Codyssey sandbox: cannot write outside the workspace ({path})")
        elif not _under(path, [_work] + _read_roots) and path != os.path.realpath(os.devnull):
            raise PermissionError(f"Codyssey sandbox: cannot read outside the workspace ({path})")
    elif event == "socket.connect" or event == "socket.bind":
        addr = args[1]
        host = addr[0] if isinstance(addr, tuple) else None
        if event == "socket.connect" and host is not None and host not in _allowed_hosts:
            raise PermissionError(f"Codyssey sandbox: network access to {host} is not allowed")
    elif event == "socket.getaddrinfo":
        host = args[0]
        if isinstance(host, str) and host not in _allowed_hosts:
            raise PermissionError(f"Codyssey sandbox: DNS lookup for {host} is not allowed")


if os.environ.get("CY_GUARD") == "1":
    sys.addaudithook(_hook)
