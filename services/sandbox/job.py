"""Entry point used INSIDE the runner container: reads a job from stdin, writes the result to stdout."""
import json
import sys

from projects import execute_job

if __name__ == "__main__":
    job = json.loads(sys.stdin.read())
    sys.stdout.write("\n__CY_RESULT__" + json.dumps(execute_job(job)))
