"""Interpret a closed set of lesson operations. No submitted syntax becomes Python bytecode."""
import ast
from time import perf_counter

from .curriculum import TOPIC

MAX_SOURCE = 4096
ALLOWED = (ast.Module, ast.Assign, ast.For, ast.If, ast.Expr, ast.Name, ast.Load, ast.Store,
           ast.List, ast.Constant, ast.Call, ast.Subscript, ast.BinOp, ast.Add, ast.Sub,
           ast.UnaryOp, ast.USub, ast.Compare, ast.Lt, ast.LtE, ast.Gt, ast.GtE, ast.Eq, ast.NotEq)
BUILTINS = {"len", "range", "print"}
COMPARISONS = {
    ast.Lt: lambda a, b: a < b, ast.LtE: lambda a, b: a <= b,
    ast.Gt: lambda a, b: a > b, ast.GtE: lambda a, b: a >= b,
    ast.Eq: lambda a, b: a == b, ast.NotEq: lambda a, b: a != b,
}


class LessonError(Exception):
    def __init__(self, category, message, line=None):
        self.category, self.message, self.line = category, message, line


def parse(source):
    if len(source) > MAX_SOURCE:
        raise LessonError("resource_limit", "The source exceeds the lesson size limit.")
    try:
        tree = ast.parse(source, mode="exec")
    except (SyntaxError, ValueError, RecursionError) as error:
        raise LessonError("syntax_error", "Check the Python syntax.", getattr(error, "lineno", None)) from None
    nodes = list(ast.walk(tree))
    if len(nodes) > 240:
        raise LessonError("resource_limit", "This submission has too many expressions.")
    for node in nodes:
        if not isinstance(node, ALLOWED):
            raise LessonError("unsupported", "This feature is outside the list lesson.", getattr(node, "lineno", None))
        if isinstance(node, ast.Name) and (node.id.startswith("_") or len(node.id) > 40):
            raise LessonError("unsupported", "Use a simple variable name.", node.lineno)
        if isinstance(node, ast.Call) and (not isinstance(node.func, ast.Name) or node.func.id not in BUILTINS):
            raise LessonError("unsupported", "Only len, range and print calls are supported.", node.lineno)
    return tree


def off_by_one_pattern(tree):
    return any(
        isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id == "range"
        and any(isinstance(arg, ast.BinOp) and isinstance(arg.op, ast.Add)
                and isinstance(arg.left, ast.Call) and isinstance(arg.left.func, ast.Name)
                and arg.left.func.id == "len" and isinstance(arg.right, ast.Constant) and arg.right.value == 1
                for arg in node.args)
        for node in ast.walk(tree)
    )


def integer(value, node):
    if type(value) is not int:
        raise LessonError("type_error", "Expected an integer here.", node.lineno)
    if abs(value) > 10_000:
        raise LessonError("resource_limit", "The integer exceeds the lesson limit.", node.lineno)
    return value


class Evaluation:
    def __init__(self, values):
        self.variables = {"nums": list(values)}
        self.output = []
        self.steps = 2500

    def tick(self, node):
        self.steps -= 1
        if self.steps < 0:
            raise LessonError("resource_limit", "The evaluation reached its step limit.", node.lineno)

    def expression(self, node):
        self.tick(node)
        match node:
            case ast.Constant(value=value):
                return integer(value, node)
            case ast.Name(id=name):
                if name not in self.variables:
                    raise LessonError("name_error", f"Name '{name}' is not defined.", node.lineno)
                return self.variables[name]
            case ast.List(elts=elements):
                return [integer(self.expression(item), item) for item in elements]
            case ast.Subscript(value=sequence, slice=index):
                items, position = self.expression(sequence), integer(self.expression(index), node)
                if not isinstance(items, list):
                    raise LessonError("type_error", "Only lists can be indexed in this lesson.", node.lineno)
                if not -len(items) <= position < len(items):
                    raise LessonError("index_error", "List index out of range.", node.lineno)
                return items[position]
            case ast.UnaryOp(op=ast.USub(), operand=operand):
                return -integer(self.expression(operand), node)
            case ast.BinOp(left=left, op=operator, right=right):
                a, b = integer(self.expression(left), node), integer(self.expression(right), node)
                return integer(a + b if isinstance(operator, ast.Add) else a - b, node)
            case ast.Compare(left=left, ops=[operator], comparators=[right]):
                return COMPARISONS[type(operator)](integer(self.expression(left), node), integer(self.expression(right), node))
            case ast.Call(func=ast.Name(id=name), args=args):
                values = [self.expression(arg) for arg in args]
                if name == "len" and len(values) == 1 and isinstance(values[0], (list, range)):
                    return len(values[0])
                if name == "range" and 1 <= len(values) <= 3:
                    try:
                        return range(*(integer(value, node) for value in values))
                    except ValueError:
                        raise LessonError("value_error", "A range step cannot be zero.", node.lineno) from None
                if name == "print" and values:
                    if len(self.output) >= 256:
                        raise LessonError("resource_limit", "The output reached the lesson limit.", node.lineno)
                    self.output.append(" ".join(str(integer(value, node)) for value in values))
                    return None
                raise LessonError("type_error", "Check the function arguments.", node.lineno)
        raise LessonError("unsupported", "This expression is outside the list lesson.", node.lineno)

    def statements(self, nodes):
        for node in nodes:
            self.tick(node)
            match node:
                case ast.Assign(targets=[ast.Name(id=name)], value=value) if name not in BUILTINS:
                    result = self.expression(value)
                    if result is None:
                        raise LessonError("unsupported", "Assign an integer, list or range.", node.lineno)
                    self.variables[name] = result
                case ast.Expr(value=value):
                    self.expression(value)
                case ast.For(target=ast.Name(id=name), iter=iterator, body=body, orelse=[]) if name not in BUILTINS:
                    values = self.expression(iterator)
                    if not isinstance(values, (list, range)):
                        raise LessonError("type_error", "This loop expects a list or range.", node.lineno)
                    for value in values:
                        self.tick(node)
                        self.variables[name] = value
                        self.statements(body)
                case ast.If(test=test, body=body, orelse=other):
                    self.statements(body if self.expression(test) else other)
                case _:
                    raise LessonError("unsupported", "This statement is outside the list lesson.", node.lineno)


def evaluate(tree, values):
    started = perf_counter()
    engine = Evaluation(values)
    nodes = tree.body
    if nodes:
        match nodes[0]:
            case ast.Assign(targets=[ast.Name(id="nums")], value=ast.List(elts=elements)):
                # Replace the exact public fixture, leaving all other assignments as written.
                if all(isinstance(item, ast.Constant) and type(item.value) is int for item in elements) and [
                    item.value for item in elements
                ] == TOPIC["example"]:
                    nodes = nodes[1:]
    error = None
    try:
        engine.statements(nodes)
    except LessonError as caught:
        error = caught
    return {
        "status": error.category if error else ("passed" if engine.output == [str(item) for item in values] else "failed"),
        "stdout": "\n".join(engine.output),
        "stderr": error.message if error else "",
        "line": error.line if error else None,
        "durationMs": round((perf_counter() - started) * 1000, 2),
    }
