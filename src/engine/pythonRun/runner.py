"""Runs a generated program inside the app (Pyodide) and in the unit tests (python3).

``input()`` has to wait for the user without blocking the interpreter. Therefore every function
that (directly or indirectly) calls ``input`` is turned into a coroutine and its calls are
awaited. Programs without ``input`` are executed completely unchanged.

``host`` must provide ``write(stream, text)`` and ``async read(prompt) -> str``.
"""

import ast
import builtins
import inspect
import json
import sys
import traceback

FILENAME = "programm.py"
INPUT_NAME = "__strukto_input__"
# Limits per "segment" (reset whenever the program waits for input).
MAX_LINES = 5000
MAX_CHARS = 200_000


class _OutputLimit(BaseException):
    pass


class _Output:
    def __init__(self, host):
        self.host = host
        self.stream = "stdout"
        self.parts = []
        self.size = 0
        self.reset()

    def reset(self):
        self.lines = 0
        self.chars = 0

    def write(self, stream, text):
        if not text:
            return 0
        if stream != self.stream:
            self.flush()
            self.stream = stream
        room = MAX_CHARS - self.chars
        self.parts.append(text[:room])
        self.size += min(len(text), room)
        self.chars += len(text)
        self.lines += text.count("\n")
        if self.chars >= MAX_CHARS or self.lines >= MAX_LINES:
            self.flush()
            raise _OutputLimit()
        if "\n" in text or self.size > 1000:
            self.flush()
        return len(text)

    def flush(self):
        if self.parts:
            text = "".join(self.parts)
            self.parts = []
            self.size = 0
            self.host.write(self.stream, text)


class _Stream:
    encoding = "utf-8"

    def __init__(self, output, name):
        self.output = output
        self.name = name

    def write(self, text):
        return self.output.write(self.name, str(text))

    def flush(self):
        self.output.flush()

    def isatty(self):
        return False


def _called_names(node):
    return {
        child.func.id
        for child in ast.walk(node)
        if isinstance(child, ast.Call) and isinstance(child.func, ast.Name)
    }


def _functions_waiting_for_input(tree):
    calls = {}
    for node in ast.walk(tree):
        if isinstance(node, ast.FunctionDef):
            calls.setdefault(node.name, set()).update(_called_names(node))
    waiting = set()
    changed = True
    while changed:
        changed = False
        for name, called in calls.items():
            if name not in waiting and ("input" in called or called & waiting):
                waiting.add(name)
                changed = True
    return waiting


class _AwaitInput(ast.NodeTransformer):
    def __init__(self, waiting):
        self.waiting = waiting

    def visit_Call(self, node):
        self.generic_visit(node)
        if not isinstance(node.func, ast.Name):
            return node
        if node.func.id == "input":
            node.func = ast.copy_location(ast.Name(id=INPUT_NAME, ctx=ast.Load()), node.func)
        elif node.func.id not in self.waiting:
            return node
        return ast.copy_location(ast.Await(value=node), node)

    def visit_FunctionDef(self, node):
        self.generic_visit(node)
        if node.name not in self.waiting:
            return node
        fields = {name: getattr(node, name) for name in node._fields if hasattr(node, name)}
        return ast.copy_location(ast.AsyncFunctionDef(**fields), node)

    def visit_GeneratorExp(self, node):
        self.generic_visit(node)
        # A generator containing ``await`` would be asynchronous and unusable for sum() & co.
        if any(isinstance(child, ast.Await) for child in ast.walk(node)):
            return ast.copy_location(ast.ListComp(elt=node.elt, generators=node.generators), node)
        return node


def prepare(source):
    tree = ast.parse(source, FILENAME)
    tree = _AwaitInput(_functions_waiting_for_input(tree)).visit(tree)
    ast.fix_missing_locations(tree)
    return compile(tree, FILENAME, "exec", flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT)


def _describe(error):
    if isinstance(error, SyntaxError):
        line = error.lineno
        text = "".join(traceback.format_exception_only(type(error), error))
    else:
        frames = [f for f in traceback.extract_tb(error.__traceback__) if f.filename == FILENAME]
        line = frames[-1].lineno if frames else None
        shown = frames if len(frames) <= 8 else frames[:3] + frames[-3:]
        text = "".join(
            f"  Zeile {f.lineno}" + ("" if f.name == "<module>" else f", in {f.name}") + "\n"
            for f in shown
        ) + "".join(traceback.format_exception_only(type(error), error))
    return {"type": type(error).__name__, "message": str(error)[:2000], "line": line, "text": text[:4000]}


async def run(source, host):
    """Executes ``source`` and returns a JSON string ``{"ok": bool, "error": {...} | null}``."""
    output = _Output(host)

    async def read_input(prompt=""):
        output.write(output.stream, str(prompt))
        output.flush()
        text = await host.read(str(prompt))
        output.reset()
        return str(text)

    namespace = {"__name__": "__main__", "__builtins__": builtins, INPUT_NAME: read_input}
    saved = sys.stdout, sys.stderr
    sys.stdout, sys.stderr = _Stream(output, "stdout"), _Stream(output, "stderr")
    error = None
    try:
        result = eval(prepare(source), namespace)
        if inspect.iscoroutine(result):
            await result
    except SystemExit:
        pass
    except _OutputLimit:
        error = {"type": "OutputLimit", "message": "", "line": None, "text": ""}
    except BaseException as caught:  # noqa: B036 - every program error is shown in the console
        error = _describe(caught)
    finally:
        try:
            output.flush()
        finally:
            sys.stdout, sys.stderr = saved
    return json.dumps({"ok": error is None, "error": error})
