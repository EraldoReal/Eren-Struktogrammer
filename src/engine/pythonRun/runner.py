"""Runs a generated program inside the app (Pyodide) and in the unit tests (python3).

``input()`` has to wait for the user without blocking the interpreter. Therefore every function
that (directly or indirectly) calls ``input`` is turned into a coroutine and its calls are
awaited. Programs without ``input`` are executed completely unchanged.

Where such a rewrite cannot work (input in classes or lambdas, input functions passed around as
values, generators) the program is *replayed* instead: it stops at the first unanswered
``input()``, and after the answer it runs again from the start with the same random seed, while
the output that is already on screen is not printed twice.

``host`` must provide ``write(stream, text)`` and ``async read(prompt) -> str``.
"""

import ast
import builtins
import inspect
import json
import random
import sys
import traceback

FILENAME = "programm.py"
INPUT_NAME = "__strukto_input__"
# Limits per "segment" (reset whenever the program waits for input).
MAX_LINES = 5000
MAX_CHARS = 200_000


class _OutputLimit(BaseException):
    pass


# --- Desk check ("Schreibtischtest") -------------------------------------------------------
# Programs converted with ``trace: true`` call ``__strukto_step__`` before every element.
TRACE_NAME = "__strukto_step__"
MAX_STEPS = 10_000
MAX_VALUE = 120
_trace = []
_trace_output = None
_trace_namespace = None  # main-program variables for the closing "end" step


def _finish_trace():
    """Adds a closing step with the main program's variables (n = "")."""
    if not _trace or _trace_namespace is None:
        return
    values = {
        name: _show(value)
        for name, value in _trace_namespace.items()
        if not name.startswith("_") and not callable(value) and not inspect.ismodule(value)
    }
    out = _trace_output.total if _trace_output is not None else 0
    _trace.append({"d": "", "n": "", "f": "<module>", "depth": 1, "vars": values, "out": out})


class StepLimit(BaseException):
    """More than MAX_STEPS steps: almost always an endless loop."""


def _show(value):
    try:
        text = repr(value)
    except Exception:  # noqa: BLE001 - a broken __repr__ must not stop the desk check
        text = "?"
    return text if len(text) <= MAX_VALUE else text[: MAX_VALUE - 1] + "…"


def _step(diagram, node, scope, branch=None):
    if len(_trace) >= MAX_STEPS:
        raise StepLimit(f"{MAX_STEPS}")
    frame = sys._getframe(1)
    depth = 0
    walker = frame
    while walker is not None:
        if walker.f_code.co_filename == FILENAME:
            depth += 1
        walker = walker.f_back
    values = {}
    for name, value in scope.items():
        if name.startswith("_") or callable(value) or inspect.ismodule(value):
            continue
        values[name] = _show(value)
    step = {
        "d": diagram,
        "n": node,
        "f": frame.f_code.co_name,
        "depth": depth,
        "vars": values,
        "out": _trace_output.total if _trace_output is not None else 0,
    }
    if branch:
        step["b"] = branch
    _trace.append(step)


class _NeedInput(BaseException):
    pass


class _Output:
    def __init__(self, host):
        self.host = host
        self.stream = "stdout"
        self.parts = []
        self.size = 0
        self.skip = 0  # characters already shown by an earlier replay
        self.total = 0  # characters written in the current attempt
        self.muted = False
        self.reset()

    def reset(self):
        self.lines = 0
        self.chars = 0

    def write(self, stream, text):
        length = len(text)
        if not text or self.muted:
            return length
        self.total += length
        if self.skip:
            seen = min(self.skip, length)
            self.skip -= seen
            text = text[seen:]
            if not text:
                return length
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
        return length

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


def _needs_replay(tree, waiting):
    reading = waiting | {"input"}

    def reads(node):
        return any(isinstance(child, ast.Name) and child.id in reading for child in ast.walk(node))

    called = {id(node.func) for node in ast.walk(tree) if isinstance(node, ast.Call)}
    for node in ast.walk(tree):
        if isinstance(node, (ast.ClassDef, ast.Lambda)) and reads(node):
            return True
        if isinstance(node, ast.Name) and isinstance(node.ctx, ast.Load) and node.id in reading:
            if id(node) not in called:
                return True
        if isinstance(node, ast.FunctionDef) and node.name in waiting:
            if node.decorator_list or any(isinstance(c, (ast.Yield, ast.YieldFrom)) for c in ast.walk(node)):
                return True
    return False


class _NarrowBareExcept(ast.NodeTransformer):
    """``except:`` would swallow the signal that stops a replayed program at ``input()``."""

    def visit_ExceptHandler(self, node):
        self.generic_visit(node)
        if node.type is None:
            node.type = ast.copy_location(ast.Name(id="Exception", ctx=ast.Load()), node)
        return node


def prepare(source):
    """Returns ``(code, replay)``."""
    tree = ast.parse(source, FILENAME)
    waiting = _functions_waiting_for_input(tree)
    replay = _needs_replay(tree, waiting)
    tree = (_NarrowBareExcept() if replay else _AwaitInput(waiting)).visit(tree)
    ast.fix_missing_locations(tree)
    return compile(tree, FILENAME, "exec", flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT), replay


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


async def _replay(code, host, output):
    answers = []
    seed = random.getrandbits(64)
    shown = 0
    while True:
        position = 0
        pending = None

        def read_input(prompt=""):
            nonlocal position, pending
            if pending is not None:
                raise _NeedInput()
            output.write(output.stream, str(prompt))
            if position < len(answers):
                position += 1
                output.reset()
                return answers[position - 1]
            pending = str(prompt)
            output.flush()
            output.muted = True  # whatever ``finally`` blocks print now is repeated later
            raise _NeedInput()

        output.skip, output.total, output.muted = shown, 0, False
        output.reset()
        random.seed(seed)
        global _trace_namespace
        namespace = {"__name__": "__main__", "__builtins__": builtins, TRACE_NAME: _step}
        _trace_namespace = namespace
        _trace.clear()  # every replay starts the program again
        original = builtins.input
        builtins.input = read_input
        try:
            eval(code, namespace)
        except _NeedInput:
            pass
        except BaseException:
            if pending is None:
                raise
        finally:
            builtins.input = original
        if pending is None:
            return
        shown = output.total
        answers.append(str(await host.read(pending)))


async def run(source, host):
    """Executes ``source`` and returns a JSON string ``{"ok": bool, "error": {...} | null}``."""
    output = _Output(host)

    async def read_input(prompt=""):
        output.write(output.stream, str(prompt))
        output.flush()
        text = await host.read(str(prompt))
        output.reset()
        return str(text)

    global _trace_output, _trace_namespace
    _trace.clear()
    _trace_output = output
    namespace = {"__name__": "__main__", "__builtins__": builtins, INPUT_NAME: read_input, TRACE_NAME: _step}
    _trace_namespace = namespace
    saved = sys.stdout, sys.stderr
    sys.stdout, sys.stderr = _Stream(output, "stdout"), _Stream(output, "stderr")
    error = None
    try:
        code, replay = prepare(source)
        if replay:
            await _replay(code, host, output)
        else:
            result = eval(code, namespace)
            if inspect.iscoroutine(result):
                await result
    except SystemExit:
        pass
    except _OutputLimit:
        error = {"type": "OutputLimit", "message": "", "line": None, "text": ""}
    except BaseException as caught:  # noqa: B036 - every program error is shown in the console
        error = _describe(caught)
    finally:
        output.muted = False
        try:
            output.flush()
        finally:
            sys.stdout, sys.stderr = saved
    result = {"ok": error is None, "error": error}
    _finish_trace()
    _trace_namespace = None
    if _trace:
        result["trace"] = list(_trace)
        _trace.clear()
    return json.dumps(result)
