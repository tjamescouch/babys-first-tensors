"""Reads {"file": ..., "ask": [expressions]} on stdin and answers with sel's own values as JSON."""
import json
import sys

import numpy as np
from sel import Program

job = json.load(sys.stdin)
with open(job["file"], encoding="utf-8") as f:
    program = Program(f.read())
print(json.dumps([np.asarray(program.eval(e)).tolist() for e in job["ask"]]))
