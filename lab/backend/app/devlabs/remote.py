"""Translate a lab *job* into a hosted OnlineCompiler.io test-suite run and normalise the result.

The result shape matches the local sandbox (`sandbox/projects.py::execute_job`) so the lab engine
does not care which provider executed a job.
"""
from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any, Dict, List

from app.services import online_compiler as oc

RUNTIME_DIR = Path(__file__).parent / "runtime"

NODE_RUN_SH = r"""#!/bin/bash
# Codyssey lab orchestrator (runs inside the hosted sandbox).
cd /sandbox
export PORT=3939 NODE_ENV=test JWT_SECRET="cy$RANDOM$RANDOM$RANDOM$RANDOM"
mkdir -p "$OUTPUT_DIR"
SERVER_CMD="$(cat cy_lab/server_cmd)"
MODE="$(cat cy_lab/mode)"
bash -c "$SERVER_CMD" > /tmp/server.log 2>&1 &
SP=$!
for i in $(seq 1 100); do
  (echo > /dev/tcp/127.0.0.1/$PORT) 2>/dev/null && break
  kill -0 $SP 2>/dev/null || break
  sleep 0.1
done
write_fail() {
  node -e '
    const fs=require("fs");const log=fs.existsSync("/tmp/server.log")?fs.readFileSync("/tmp/server.log","utf8"):"";
    fs.writeFileSync(process.env.OUTPUT_DIR+"/results.json",JSON.stringify({tests:[{name:"startup::"+process.argv[1],status:"failed",output:log.slice(-3000)}]}));' "$1"
}
if ! (echo > /dev/tcp/127.0.0.1/$PORT) 2>/dev/null; then
  write_fail "Your server starts and listens on process.env.PORT"
  echo "[server did not start]"; tail -c 1500 /tmp/server.log; exit 0
fi
if [ "$MODE" = "request" ]; then
  node -e '
    const reqs=JSON.parse(require("fs").readFileSync("cy_lab/requests.json","utf8"));
    (async()=>{const out=[];for(const r of reqs){const t=Date.now();try{
      const opt={method:r.method||"GET",headers:r.headers||{}};
      if(r.body!==undefined&&r.body!==null){opt.body=typeof r.body==="string"?r.body:JSON.stringify(r.body);if(!Object.keys(opt.headers).some(k=>k.toLowerCase()==="content-type"))opt.headers["Content-Type"]="application/json";}
      const res=await fetch("http://127.0.0.1:"+process.env.PORT+r.url,opt);const text=await res.text();const h={};res.headers.forEach((v,k)=>h[k]=v);
      out.push({status_code:res.status,headers:h,body:text.slice(0,1500),response_time_ms:Date.now()-t});}catch(e){out.push({status_code:0,headers:{},body:"",error:String(e.message),response_time_ms:0});}}
      console.log("CY_RESP:"+Buffer.from(JSON.stringify(out)).toString("base64"));})();'
  echo '{"tests":[{"name":"request::sent","status":"passed"}]}' > "$OUTPUT_DIR/results.json"
elif [ "$MODE" = "run" ]; then
  sleep 0.5
  echo '{"tests":[{"name":"run::started","status":"passed"}]}' > "$OUTPUT_DIR/results.json"
else
  ONLY="$(cat cy_lab/only 2>/dev/null)"
  node cy_lab/testrunner.js --base http://127.0.0.1:$PORT --tests cy_lab/tests --out /tmp/out.json --timeout 8000 ${ONLY:+--only "$ONLY"}
  node -e '
    const fs=require("fs");const d=JSON.parse(fs.readFileSync("/tmp/out.json","utf8"));
    fs.writeFileSync(process.env.OUTPUT_DIR+"/results.json",JSON.stringify({tests:d.tests.map(t=>({name:t.file+"::"+t.name,status:t.passed?"passed":"failed",output:(t.message||"")+(t.expected!==undefined?"\nexpected: "+t.expected+"\nactual:   "+t.actual:"")}))}));'
fi
echo "----- server log -----"
tail -c 1500 /tmp/server.log
kill $SP 2>/dev/null
exit 0
"""

PY_REQUEST_SCRIPT = r'''
import base64, json, sys, time
sys.path.insert(0, ".")
from fastapi.testclient import TestClient
mod = sys.argv[1] if len(sys.argv) > 1 else "app.main:app"
m, a = mod.split(":")
import importlib
app = getattr(importlib.import_module(m), a)
reqs = json.load(open("cy_lab/requests.json"))
out = []
with TestClient(app) as c:
    for r in reqs:
        t = time.time()
        try:
            kw = {"headers": r.get("headers") or {}}
            body = r.get("body")
            if body is not None:
                kw["content"] = body if isinstance(body, str) else json.dumps(body)
                if not any(k.lower() == "content-type" for k in kw["headers"]):
                    kw["headers"]["Content-Type"] = "application/json"
            res = c.request(r.get("method", "GET"), r["url"], **kw)
            out.append({"status_code": res.status_code, "headers": dict(res.headers), "body": res.text[:1500],
                        "response_time_ms": round((time.time() - t) * 1000, 1)})
        except Exception as e:
            out.append({"status_code": 0, "headers": {}, "body": "", "error": str(e), "response_time_ms": 0})
print("CY_RESP:" + base64.b64encode(json.dumps(out).encode()).decode())
'''


def _safe(path: str) -> str:
    p = path.replace("\\", "/").lstrip("/")
    if ".." in p.split("/") or p.startswith("cy_lab"):
        raise ValueError(f"illegal path {path}")
    return p


def _result_skeleton() -> Dict[str, Any]:
    return {"status": "infrastructure_error", "tests": [], "passed": 0, "total": 0, "output": "", "exit_code": None, "responses": [], "isolation": "onlinecompiler.io"}


async def run_job_remote(job: Dict[str, Any]) -> Dict[str, Any]:
    runtime = job["runtime"]
    mode = job.get("mode", "test")
    files: Dict[str, str] = {_safe(k): v for k, v in (job.get("files") or {}).items()}
    for k, v in (job.get("hidden_files") or {}).items():
        files[k.lstrip("/")] = v
    for _k in list(files):
        if not files[_k].strip():
            files[_k] = "# (empty)\n"
    result = _result_skeleton()
    timeout = int(min(max(job.get("timeout_s", 25), 10), 45))

    if runtime == "python":
        return await _run_python(job, mode, files, result, timeout)
    return await _run_node(job, mode, files, result, timeout)


async def _run_node(job, mode, files, result, timeout):
    entry = job.get("entry") or "server.js"
    if entry.startswith("rpc:"):
        server_cmd = f"node cy_lab/rpc.js {entry[4:]}"
    elif entry.startswith("script:"):
        return await _run_script(job, "javascript", entry[7:], files, result)
    else:
        server_cmd = f"node {entry}"
    files["cy_lab/orchestrate.sh"] = NODE_RUN_SH
    files["cy_lab/server_cmd"] = server_cmd
    files["cy_lab/mode"] = mode
    files["cy_lab/rpc.js"] = (RUNTIME_DIR / "rpc.js").read_text(encoding="utf-8")
    files["cy_lab/testrunner.js"] = (RUNTIME_DIR / "testrunner.js").read_text(encoding="utf-8")
    for name, src in (job.get("tests") or {}).items():
        files[f"cy_lab/tests/{name}"] = src
    if job.get("only"):
        files["cy_lab/only"] = ",".join(job["only"])
    if mode == "request":
        files["cy_lab/requests.json"] = json.dumps((job.get("requests") or [])[:20])
    resp = await oc.run_suite("nodejs-24-tests", files, command="bash cy_lab/orchestrate.sh", time_limit=timeout)
    return _from_suite(resp, mode, result, file_prefix_split=True)


async def _run_python(job, mode, files, result, timeout):
    entry = job.get("entry") or "uvicorn:app.main:app"
    if entry.startswith("script:"):
        return await _run_script(job, "python", entry[7:], files, result)
    for _k in [k for k in files if k.endswith("__init__.py")]:
        if files[_k].strip() in ("", "# (empty)"):
            del files[_k]  # the hosted API rejects "__init__.py"; Python 3 namespace packages work without it
    files.setdefault("conftest.py", "# root conftest: puts the project root on sys.path\n")
    if mode == "test":
        for name, src in (job.get("tests") or {}).items():
            files[f"tests/{name}"] = src
        cmd = "python -m pytest -q -p no:cacheprovider --junitxml=$OUTPUT_DIR/report.xml tests > /tmp/pytest.out 2>&1; tail -c 1200 /tmp/pytest.out >&2; exit 0"
        if job.get("only"):
            cmd = cmd.replace(" tests ", " " + " ".join(f"tests/{o}.py" for o in job["only"]) + " ")
        resp = await oc.run_suite("python-3.14-tests", files, command=f'mkdir -p "$OUTPUT_DIR"; {cmd}', time_limit=timeout)
        return _from_suite(resp, mode, result, file_prefix_split=False)
    # run / request: load the ASGI app in-process (TestClient)
    files["cy_lab/requests.json"] = json.dumps((job.get("requests") or [])[:20])
    files["cy_lab/req.py"] = PY_REQUEST_SCRIPT
    target = entry[8:] if entry.startswith("uvicorn:") else "app.main:app"
    cmd = f'mkdir -p "$OUTPUT_DIR"; python cy_lab/req.py {target}; echo \'{{"tests":[{{"name":"run::ok","status":"passed"}}]}}\' > "$OUTPUT_DIR/results.json"'
    resp = await oc.run_suite("python-3.14-tests", files, command=cmd, time_limit=timeout)
    return _from_suite(resp, mode, result, file_prefix_split=True)


async def _run_script(job, language, path, files, result):
    path = _safe(path)
    code = files.get(path, "")
    extra = [{"name": n, "content": c} for n, c in files.items() if n != path][:19]
    resp = await oc.run_code(language, code, stdin=job.get("stdin", ""), time_limit=min(job.get("timeout_s", 10), 20), files=extra or None)
    out = (resp.get("output") or "") + (("\n" + resp["error"]) if resp.get("error") else "")
    status = "ok" if resp.get("exit_code") == 0 else ("timeout" if resp.get("exit_code") == 124 else "runtime_error")
    result.update(status=status, output=out, exit_code=resp.get("exit_code"))
    return result


def _from_suite(resp: Dict[str, Any], mode: str, result: Dict[str, Any], file_prefix_split: bool) -> Dict[str, Any]:
    run = resp.get("run") or {}
    log = (run.get("output") or "") + (("\n" + run["error"]) if run.get("error") else "")
    verdict = resp.get("verdict")
    if verdict in ("no_report", "internal_error", "time_limit_exceeded", "memory_limit_exceeded", "runtime_error"):
        result.update(status="timeout" if verdict == "time_limit_exceeded" else "infrastructure_error", output=f"[{verdict}]\n{log}")
        return result
    tests: List[Dict[str, Any]] = []
    for t in resp.get("tests") or []:
        name = t.get("name") or ""
        if file_prefix_split and "::" in name:
            f, n = name.split("::", 1)
        else:
            f = (t.get("classname") or "tests").split(".")[-1]
            n = re.sub(r"^test_", "", name).replace("_", " ")
        ok = t.get("status") == "passed"
        tests.append({"file": re.sub(r"^test_", "", f), "name": n, "passed": ok, "message": "" if ok else (t.get("message") or "")[:500]})
    m = re.search(r"CY_RESP:([A-Za-z0-9+/=]+)", log)
    if m:
        import base64

        result["responses"] = json.loads(base64.b64decode(m.group(1)).decode())
        log = log.replace(m.group(0), "")
    startup_failed = any(t["file"] == "startup" for t in tests)
    if mode == "test":
        result["tests"] = tests
        result["status"] = "startup_failed" if startup_failed else ("passed" if tests and all(t["passed"] for t in tests) else "failed")
    else:
        result["status"] = "startup_failed" if startup_failed else "ok"
        if startup_failed:
            result["output"] = tests[0]["message"]
            return result
    result["output"] = log.strip()
    result["duration_ms"] = round((run.get("time") or 0) * 1000)
    return result
