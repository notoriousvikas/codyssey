"""Resource limiting + process-tree control for sandboxed student processes.

POSIX:   RLIMIT_AS / RLIMIT_CPU / RLIMIT_NPROC / RLIMIT_FSIZE applied in the child via preexec_fn,
         and the child runs in its own session so the whole group can be killed.
Windows: the child is assigned to a Job Object with a per-process memory cap, an
         active-process cap and KILL_ON_JOB_CLOSE so the whole tree dies with the job.
"""
from __future__ import annotations

import os
import signal
import subprocess
import sys
from typing import Any, Dict, List, Optional

IS_WINDOWS = os.name == "nt"


class LimitedProcess:
    """A subprocess.Popen wrapper that enforces memory / process-count limits."""

    def __init__(
        self,
        cmd: List[str],
        cwd: str,
        env: Dict[str, str],
        memory_mb: int = 256,
        cpu_seconds: int = 30,
        max_procs: int = 32,
        stdin: Any = subprocess.DEVNULL,
        stdout: Any = subprocess.PIPE,
        stderr: Any = subprocess.PIPE,
    ) -> None:
        self.memory_mb = memory_mb
        self._job = None
        kwargs: Dict[str, Any] = dict(cwd=cwd, env=env, stdin=stdin, stdout=stdout, stderr=stderr)
        if IS_WINDOWS:
            kwargs["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP | subprocess.CREATE_NO_WINDOW
        else:
            def _preexec() -> None:  # pragma: no cover - POSIX only
                import resource

                os.setsid()
                limit = memory_mb * 1024 * 1024
                # Node/V8 reserves a lot of virtual memory, so AS is only applied to non-node commands.
                if "node" not in os.path.basename(cmd[0]).lower():
                    resource.setrlimit(resource.RLIMIT_AS, (limit * 2, limit * 2))
                resource.setrlimit(resource.RLIMIT_CPU, (cpu_seconds, cpu_seconds))
                resource.setrlimit(resource.RLIMIT_NPROC, (max_procs, max_procs))
                resource.setrlimit(resource.RLIMIT_FSIZE, (10 * 1024 * 1024, 10 * 1024 * 1024))

            kwargs["preexec_fn"] = _preexec
        self.proc = subprocess.Popen(cmd, **kwargs)
        if IS_WINDOWS:
            self._job = _assign_job(self.proc, memory_mb, max_procs)

    @property
    def pid(self) -> int:
        return self.proc.pid

    def poll(self) -> Optional[int]:
        return self.proc.poll()

    def kill_tree(self) -> None:
        if IS_WINDOWS:
            if self._job:
                _close_job(self._job)
                self._job = None
            try:
                subprocess.run(
                    ["taskkill", "/F", "/T", "/PID", str(self.proc.pid)],
                    capture_output=True,
                    timeout=5,
                )
            except Exception:
                pass
        else:  # pragma: no cover
            try:
                os.killpg(os.getpgid(self.proc.pid), signal.SIGKILL)
            except Exception:
                pass
        try:
            self.proc.kill()
        except Exception:
            pass


# --------------------------------------------------------------------------- Windows job objects
if IS_WINDOWS:
    import ctypes
    from ctypes import wintypes

    _k32 = ctypes.WinDLL("kernel32", use_last_error=True)

    class _IO_COUNTERS(ctypes.Structure):
        _fields_ = [(n, ctypes.c_ulonglong) for n in (
            "ReadOperationCount", "WriteOperationCount", "OtherOperationCount",
            "ReadTransferCount", "WriteTransferCount", "OtherTransferCount")]

    class _BASIC(ctypes.Structure):
        _fields_ = [
            ("PerProcessUserTimeLimit", ctypes.c_longlong),
            ("PerJobUserTimeLimit", ctypes.c_longlong),
            ("LimitFlags", wintypes.DWORD),
            ("MinimumWorkingSetSize", ctypes.c_size_t),
            ("MaximumWorkingSetSize", ctypes.c_size_t),
            ("ActiveProcessLimit", wintypes.DWORD),
            ("Affinity", ctypes.c_size_t),
            ("PriorityClass", wintypes.DWORD),
            ("SchedulingClass", wintypes.DWORD),
        ]

    class _EXTENDED(ctypes.Structure):
        _fields_ = [
            ("BasicLimitInformation", _BASIC),
            ("IoInfo", _IO_COUNTERS),
            ("ProcessMemoryLimit", ctypes.c_size_t),
            ("JobMemoryLimit", ctypes.c_size_t),
            ("PeakProcessMemoryUsed", ctypes.c_size_t),
            ("PeakJobMemoryUsed", ctypes.c_size_t),
        ]

    _JOB_LIMIT_ACTIVE_PROCESS = 0x8
    _JOB_LIMIT_PROCESS_MEMORY = 0x100
    _JOB_LIMIT_KILL_ON_CLOSE = 0x2000
    _ExtendedLimitInformation = 9

    _k32.CreateJobObjectW.restype = wintypes.HANDLE
    _k32.OpenProcess.restype = wintypes.HANDLE
    _k32.AssignProcessToJobObject.argtypes = [wintypes.HANDLE, wintypes.HANDLE]
    _k32.SetInformationJobObject.argtypes = [wintypes.HANDLE, ctypes.c_int, ctypes.c_void_p, wintypes.DWORD]
    _k32.CloseHandle.argtypes = [wintypes.HANDLE]

    def _assign_job(proc: subprocess.Popen, memory_mb: int, max_procs: int):
        try:
            job = _k32.CreateJobObjectW(None, None)
            if not job:
                return None
            info = _EXTENDED()
            info.BasicLimitInformation.LimitFlags = (
                _JOB_LIMIT_ACTIVE_PROCESS | _JOB_LIMIT_PROCESS_MEMORY | _JOB_LIMIT_KILL_ON_CLOSE
            )
            info.BasicLimitInformation.ActiveProcessLimit = max_procs
            info.ProcessMemoryLimit = memory_mb * 1024 * 1024
            if not _k32.SetInformationJobObject(job, _ExtendedLimitInformation, ctypes.byref(info), ctypes.sizeof(info)):
                _k32.CloseHandle(job)
                return None
            handle = _k32.OpenProcess(0x1F0FFF, False, proc.pid)
            if not handle or not _k32.AssignProcessToJobObject(job, handle):
                _k32.CloseHandle(job)
                return None
            _k32.CloseHandle(handle)
            return job
        except Exception:
            return None

    def _close_job(job) -> None:
        try:
            _k32.CloseHandle(job)
        except Exception:
            pass

else:  # pragma: no cover

    def _assign_job(proc, memory_mb, max_procs):
        return None

    def _close_job(job) -> None:
        return None


def describe_limits() -> Dict[str, Any]:
    return {
        "platform": sys.platform,
        "memory_limit": "job-object" if IS_WINDOWS else "rlimit",
        "process_tree_kill": True,
    }
