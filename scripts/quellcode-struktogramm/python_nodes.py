"""Wandelt eine Python-Datei in Struktogramm-Elemente um (Ausgabe: JSON auf stdout)."""

import ast
import io
import json
import sys
import tokenize

source = open(sys.argv[1], encoding="utf-8").read()
comments = {}
for token in tokenize.generate_tokens(io.StringIO(source).readline):
    if token.type == tokenize.COMMENT:
        comments[token.start[0]] = token.string
used = set()
diagrams = []


def seq(text):
    return {"type": "sequence", "text": text}


def iff(text, then, other=()):
    return {"type": "if", "text": text, "thenBranch": list(then), "elseBranch": list(other)}


def loop(kind, text, body):
    return {"type": kind, "text": text, "body": list(body)}


def code(node):
    text = ast.get_source_segment(source, node)
    return text if text is not None else ast.unparse(node)


def comments_before(line):
    found = [n for n in sorted(comments) if n <= line and n not in used]
    used.update(found)
    return [seq("\n".join(comments[n] for n in found))] if found else []


def block(statements, owner):
    out = []
    for statement in statements:
        out += comments_before(statement.lineno)
        out += convert(statement, owner)
    return out


def function(node, owner):
    name = f"{owner} › {node.name}"
    entry = {"name": name, "params": code(node.args) if node.args.args else ast.unparse(node.args), "nodes": []}
    diagrams.append(entry)
    head = [seq(f"Dekorator: @{code(d)}") for d in node.decorator_list]
    entry["nodes"] = head + block(node.body, name)
    kind = "Asynchrone Funktion" if isinstance(node, ast.AsyncFunctionDef) else "Funktion"
    return [{"type": "subroutine", "text": f"{kind} definieren: {node.name} → {name}"}]


def convert(node, owner):
    if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
        return function(node, owner)
    if isinstance(node, ast.ClassDef):
        name = f"{owner} › {node.name}"
        entry = {"name": name, "params": "", "nodes": []}
        diagrams.append(entry)
        bases = ", ".join(code(b) for b in node.bases)
        entry["nodes"] = [seq(f"Klasse {node.name}" + (f" erbt von {bases}" if bases else ""))] + block(node.body, name)
        return [{"type": "subroutine", "text": f"Klasse definieren: {node.name} → {name}"}]
    if isinstance(node, ast.If):
        return [iff(code(node.test), block(node.body, owner), block(node.orelse, owner))]
    if isinstance(node, ast.While):
        out = [loop("while", f"Wiederhole solange {code(node.test)}", block(node.body, owner))]
        return out + ([seq("Nach der Schleife (else):")] + block(node.orelse, owner) if node.orelse else [])
    if isinstance(node, (ast.For, ast.AsyncFor)):
        out = [loop("for", f"Für jedes {code(node.target)} in {code(node.iter)}", block(node.body, owner))]
        return out + ([seq("Nach der Schleife (else):")] + block(node.orelse, owner) if node.orelse else [])
    if isinstance(node, (ast.With, ast.AsyncWith)):
        items = ", ".join(code(i) for i in node.items)
        return [seq(f"Mit Kontext: {items} – Anfang")] + block(node.body, owner) + [seq("Ende Kontext")]
    if isinstance(node, ast.Try):
        out = [seq("Versuche:")] + block(node.body, owner)
        for handler in node.handlers:
            kind = code(handler.type) if handler.type else "beliebig"
            alias = f" als {handler.name}" if handler.name else ""
            out.append(iff(f"Fehler aufgetreten: {kind}{alias}?", block(handler.body, owner)))
        if node.orelse:
            out += [seq("Wenn kein Fehler auftrat:")] + block(node.orelse, owner)
        if node.finalbody:
            out += [seq("Abschließend immer:")] + block(node.finalbody, owner) + [seq("Ende Abschluss")]
        return out + [seq("Ende Versuch")]
    if isinstance(node, ast.Return):
        return [seq(f"Rückgabe: {code(node.value)}" if node.value else "Rückgabe")]
    if isinstance(node, ast.Raise):
        return [seq("Fehler auslösen: " + (code(node.exc) if node.exc else "(erneut)"))]
    if isinstance(node, ast.Assign):
        targets = " = ".join(code(t) for t in node.targets)
        return [seq(f"Zuweisung: {targets} = {code(node.value)}")]
    if isinstance(node, (ast.AugAssign, ast.AnnAssign)):
        return [seq(f"Zuweisung: {code(node)}")]
    if isinstance(node, (ast.Import, ast.ImportFrom)):
        return [seq(f"Einbinden: {code(node)}")]
    if isinstance(node, ast.Expr):
        if isinstance(node.value, ast.Constant) and isinstance(node.value.value, str):
            return [seq(f'Beschreibung: """{node.value.value}"""')]
        if isinstance(node.value, ast.Call):
            return [seq(f"Aufruf: {code(node.value)}")]
        return [seq(code(node))]
    if isinstance(node, ast.Break):
        return [seq("Schleife abbrechen")]
    if isinstance(node, ast.Continue):
        return [seq("Nächster Durchlauf")]
    return [seq(code(node))]


module = {"name": sys.argv[2], "params": "", "nodes": []}
diagrams.insert(0, module)
module["nodes"] = block(ast.parse(source).body, sys.argv[2])
module["nodes"] += comments_before(10**9)
json.dump(diagrams, sys.stdout, ensure_ascii=False)
